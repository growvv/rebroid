#!/usr/bin/env python3
"""redroidctl — 通过 Rebroid orchestrator API 管理受管 redroid 实例。

供 AI agent / skill 使用。所有创建的实例都带 com.rebroid.managed=true 标签，
因此会出现在 Rebroid 控制台的 Apps 页面。

用法：
    scripts/redroidctl.py list
    scripts/redroidctl.py create --name exp-2 [--image redroid/redroid:14.0.0-latest] \
        [--memory 2048] [--cpus 2] [--wait] [--json]
    scripts/redroidctl.py start|stop|recreate <name-or-id> [--wait]
    scripts/redroidctl.py remove <name-or-id> [--keep-data]
    scripts/redroidctl.py status <name-or-id> [--json]
    scripts/redroidctl.py adb <name-or-id>        # 打印 adb 连接地址
    scripts/redroidctl.py images                  # 列出可用镜像

依赖：docker CLI（读取 orchestrator 地址与共享密钥），python3。
退出码：0 成功，1 失败，2 参数错误。
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

ORCHESTRATOR_CONTAINER = os.environ.get("REBROID_ORCHESTRATOR_CONTAINER", "deploy-orchestrator-1")
API_PORT = int(os.environ.get("REBROID_API_PORT", "4100"))
OWNER = os.environ.get("REBROID_OWNER", "admin")
DEFAULT_IMAGE = os.environ.get("REBROID_IMAGE", "redroid/redroid:14.0.0-latest")


def sh(cmd: list[str]) -> str:
    return subprocess.run(cmd, capture_output=True, text=True).stdout.strip()


def orchestrator_url() -> str:
    explicit = os.environ.get("REBROID_ORCHESTRATOR_URL")
    if explicit:
        return explicit.rstrip("/")
    ips = sh(["docker", "inspect", ORCHESTRATOR_CONTAINER, "--format",
              "{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}"]).split()
    if not ips:
        sys.exit(f"找不到容器 {ORCHESTRATOR_CONTAINER}（Rebroid 在运行吗？）。"
                 f"可用 REBROID_ORCHESTRATOR_URL 覆盖。")
    return f"http://{ips[0]}:{API_PORT}"


def secret() -> str:
    explicit = os.environ.get("REBROID_SHARED_SECRET")
    if explicit:
        return explicit
    s = sh(["docker", "exec", ORCHESTRATOR_CONTAINER, "cat", "/app/secrets/rebroid-shared-secret"])
    if not s:
        sys.exit("读取不到 orchestrator 共享密钥。")
    return s


class Api:
    def __init__(self) -> None:
        self.base = orchestrator_url()
        self.base_headers = {
            "x-orchestrator-secret": secret(),
            "x-rebroid-user-id": OWNER,
            "x-rebroid-device-user": OWNER,
        }

    def call(self, method: str, path: str, body: dict | None = None) -> tuple[int, object]:
        headers = dict(self.base_headers)
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(self.base + "/api/v1" + path, data=data, method=method,
                                     headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                raw = r.read().decode()
                return r.status, (json.loads(raw) if raw else None)
        except urllib.error.HTTPError as e:
            raw = e.read().decode()
            try:
                return e.code, json.loads(raw)
            except json.JSONDecodeError:
                return e.code, raw

    def devices(self) -> list[dict]:
        status, data = self.call("GET", "/devices")
        if status != 200 or not isinstance(data, list):
            sys.exit(f"列取设备失败: HTTP {status} {data}")
        return data


def find_device(api: Api, ref: str) -> dict:
    devices = api.devices()
    for d in devices:
        if d.get("id") == ref or d.get("name") == ref:
            return d
    # 允许唯一前缀匹配
    matches = [d for d in devices if str(d.get("id", "")).startswith(ref)]
    if len(matches) == 1:
        return matches[0]
    sys.exit(f"找不到设备 '{ref}'。现有: {[d.get('name') for d in devices]}")


def current_status(device: dict) -> str:
    s = device.get("status")
    if isinstance(s, dict):
        return str(s.get("currentStatus") or s.get("lifecycleStage") or "?")
    return str(s or "?")


def wait_for(api: Api, device_id: str, targets: set[str], timeout_s: int = 180) -> dict:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        status, d = api.call("GET", f"/devices/{device_id}")
        if status == 200 and isinstance(d, dict):
            st = current_status(d)
            if st in targets:
                return d
            if st in {"error", "failed"}:
                return d
        time.sleep(3)
    return {"status": "timeout"}


def print_device(d: dict, as_json: bool) -> None:
    if as_json:
        print(json.dumps(d, ensure_ascii=False, indent=2))
        return
    st = current_status(d)
    extra = ""
    s = d.get("status")
    if isinstance(s, dict) and s.get("message"):
        extra = f"  ({s['message']})"
    print(f"{d.get('name'):20s} {str(d.get('id'))[:8]}  {st}{extra}")


def cmd_list(api: Api, args) -> int:
    devices = api.devices()
    if args.json:
        print(json.dumps(devices, ensure_ascii=False, indent=2))
        return 0
    if not devices:
        print("（没有受管设备）")
        return 0
    for d in devices:
        print_device(d, False)
    return 0


def cmd_images(api: Api, args) -> int:
    status, data = api.call("GET", "/platform/docker/images")
    if status != 200:
        print(f"获取镜像失败: HTTP {status}", file=sys.stderr)
        return 1
    items = data if isinstance(data, list) else (data or {}).get("images", [])
    seen = set()
    for img in items:
        refs = img.get("repoTags") or img.get("names") or []
        for ref in refs:
            if "redroid" in ref and ref not in seen:
                seen.add(ref)
                print(ref)
    if not seen:
        print("（未找到 redroid 镜像；可 docker pull redroid/redroid:14.0.0-latest）")
    return 0


def cmd_create(api: Api, args) -> int:
    body = {
        "name": args.name,
        "kind": "managed",
        "ownerUserId": OWNER,
        "containerImage": args.image,
    }
    if args.memory:
        body["memoryLimitMb"] = args.memory
    if args.cpus:
        body["cpuLimitCpus"] = args.cpus
    if args.inactivity is not None:
        body["inactivityTimeoutSeconds"] = args.inactivity
    status, data = api.call("POST", "/devices", body)
    if status not in (200, 201):
        print(f"创建失败: HTTP {status} {json.dumps(data, ensure_ascii=False)[:400]}", file=sys.stderr)
        return 1
    dev_id = data.get("id")
    print(f"已创建 {args.name} (id={dev_id})，状态={data.get('status')}")
    if args.wait:
        d = wait_for(api, dev_id, {"running"})
        st = current_status(d)
        print(f"等待结果: {st}")
        if st != "running":
            print(json.dumps(d, ensure_ascii=False)[:400], file=sys.stderr)
            return 1
        print_adb(api, d)
    if args.json:
        print(json.dumps(data, ensure_ascii=False, indent=2))
    return 0


def lifecycle(api: Api, ref: str, action: str, wait: bool) -> int:
    d = find_device(api, ref)
    dev_id = d["id"]
    status, data = api.call("POST", f"/devices/{dev_id}/lifecycle/{action}", {})
    if status not in (200, 201):
        print(f"{action} 失败: HTTP {status} {json.dumps(data, ensure_ascii=False)[:300]}", file=sys.stderr)
        return 1
    print(f"{action} 已提交: {d.get('name')} -> {current_status(data) if isinstance(data, dict) else ''}")
    if wait:
        target = {"running"} if action in ("start", "recreate") else {"stopped"}
        result = wait_for(api, dev_id, target)
        st = current_status(result)
        print(f"等待结果: {st}")
        return 0 if st in target else 1
    return 0


def cmd_remove(api: Api, args) -> int:
    d = find_device(api, args.ref)
    q = "false" if args.keep_data else "true"
    status, data = api.call("DELETE", f"/devices/{d['id']}?removeData={q}")
    if status not in (200, 202, 204):
        print(f"删除失败: HTTP {status} {json.dumps(data, ensure_ascii=False)[:300]}", file=sys.stderr)
        return 1
    print(f"已删除 {d.get('name')}（数据卷{'保留' if args.keep_data else '一并删除'}）")
    return 0


def cmd_status(api: Api, args) -> int:
    d = find_device(api, args.ref)
    print_device(d, args.json)
    return 0


def print_adb(api: Api, device: dict) -> None:
    name = device.get("name")
    dev_id = str(device.get("id", ""))
    container = None
    for line in sh(["docker", "ps", "--format", "{{.Names}}"]).splitlines():
        if f"rebroid-runtime-{name}-{dev_id[:8]}" in line or f"rebroid-runtime-{name}" in line:
            container = line
            break
    if not container:
        print(f"adb: 容器未运行（先 start）")
        return
    ips = sh(["docker", "inspect", container, "--format",
              "{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}"]).split()
    if ips:
        print(f"adb: {ips[0]}:5555   （adb connect {ips[0]}:5555）")


def cmd_adb(api: Api, args) -> int:
    d = find_device(api, args.ref)
    if current_status(d) != "running":
        print(f"{d.get('name')} 未运行，先执行: redroidctl.py start {args.ref}", file=sys.stderr)
        return 1
    print_adb(api, d)
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="通过 Rebroid API 管理受管 redroid 实例")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("list"); p.add_argument("--json", action="store_true"); p.set_defaults(fn=cmd_list)
    p = sub.add_parser("images"); p.set_defaults(fn=cmd_images)
    p = sub.add_parser("create")
    p.add_argument("--name", required=True)
    p.add_argument("--image", default=DEFAULT_IMAGE)
    p.add_argument("--memory", type=int, default=None, help="内存上限 MB（默认服务端策略）")
    p.add_argument("--cpus", type=float, default=None, help="CPU 核数")
    p.add_argument("--inactivity", type=int, default=None, help="空闲超时秒数")
    p.add_argument("--wait", action="store_true", help="等到 running 再返回")
    p.add_argument("--json", action="store_true")
    p.set_defaults(fn=cmd_create)
    for action in ("start", "stop", "recreate"):
        p = sub.add_parser(action)
        p.add_argument("ref", help="设备名或 id")
        p.add_argument("--wait", action="store_true")
        p.set_defaults(fn=lambda a, act=action: lifecycle(a.api, a.ref, act, a.wait))
    p = sub.add_parser("remove")
    p.add_argument("ref")
    p.add_argument("--keep-data", action="store_true", help="保留数据卷")
    p.set_defaults(fn=cmd_remove)
    p = sub.add_parser("status"); p.add_argument("ref"); p.add_argument("--json", action="store_true"); p.set_defaults(fn=cmd_status)
    p = sub.add_parser("adb"); p.add_argument("ref"); p.set_defaults(fn=cmd_adb)

    args = ap.parse_args()
    args.api = Api()
    return args.fn(args.api, args)


if __name__ == "__main__":
    sys.exit(main())
