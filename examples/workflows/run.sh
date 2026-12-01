#!/usr/bin/env bash
# 创建并运行一个工作流 YAML（在指定设备上），然后轮询结果。
# 用法：examples/workflows/run.sh <workflow.yaml> [device-name]
#   device-name 默认 exp-1
set -euo pipefail

YAML_FILE="${1:?用法: $0 <workflow.yaml> [device-name]}"
DEVICE_NAME="${2:-exp-1}"
[ -f "$YAML_FILE" ] || { echo "文件不存在: $YAML_FILE" >&2; exit 1; }

ORCH=$(docker inspect deploy-orchestrator-1 --format '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' 2>/dev/null | awk '{print $1}')
[ -z "$ORCH" ] && { echo "找不到 deploy-orchestrator-1，Rebroid 在运行吗？" >&2; exit 1; }
SECRET=$(docker exec deploy-orchestrator-1 cat /app/secrets/rebroid-shared-secret | tr -d '\n')

/usr/bin/python3 - "$ORCH" "$SECRET" "$YAML_FILE" "$DEVICE_NAME" <<'PY'
import sys, json, time, urllib.request, urllib.error
orch, secret, path, device_name = sys.argv[1:5]
H = {"x-orchestrator-secret": secret, "Content-Type": "application/json",
     "x-rebroid-user-id": "admin", "x-rebroid-device-user": "admin"}

def call(method, p, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"http://{orch}:4100/api/v1{p}", data=data, method=method, headers=H)
    try:
        return json.load(urllib.request.urlopen(req, timeout=60))
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:400]}")

# 1. 找设备
devices = call("GET", "/devices")
dev = next((d for d in devices if d.get("name") == device_name), None)
if not dev:
    sys.exit(f"没有名为 {device_name} 的设备。可用: {[d.get('name') for d in devices]}")
dev_id = dev["id"]
status = dev.get("status", {})
st = status.get("currentStatus") if isinstance(status, dict) else status
print(f"设备 {device_name} ({dev_id}) 状态={st}")
if st != "running":
    print("启动设备…")
    call("POST", f"/devices/{dev_id}/lifecycle/start", {})
    for _ in range(40):
        d = call("GET", f"/devices/{dev_id}")
        s = d.get("status", {})
        st = s.get("currentStatus") if isinstance(s, dict) else s
        if st == "running":
            break
        time.sleep(3)
    else:
        sys.exit("设备未能启动")

# 1.5 确保 display-sidecar 的 adb 已连上该设备（sidecar 重启后会丢连接）
import subprocess
container = None
for line in subprocess.run(["docker", "ps", "--format", "{{.Names}}"], capture_output=True, text=True).stdout.splitlines():
    if f"rebroid-runtime-{device_name}" in line:
        container = line
        break
if container:
    ip = subprocess.run(["docker", "inspect", container, "--format",
                         "{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}"],
                        capture_output=True, text=True).stdout.split()[0]
    serial = f"{ip}:5555"
    subprocess.run(["docker", "exec", "rebroid-display-sidecar", "adb", "connect", serial],
                   capture_output=True, text=True)
    st = subprocess.run(["docker", "exec", "rebroid-display-sidecar", "adb", "-s", serial, "get-state"],
                        capture_output=True, text=True).stdout.strip()
    print(f"sidecar adb: {serial} -> {st or 'unknown'}")

# 2. 创建 workflow
yaml = open(path, encoding="utf-8").read()
wf = call("POST", "/automations", {"ownerUserId": "admin", "yaml": yaml})
wid = wf["id"]
print(f"已创建 workflow: {wf.get('name')} ({wid})")

# 3. 运行
run = call("POST", f"/automations/{wid}/runs", {"ownerUserId": "admin", "targetDeviceId": dev_id})
rid = run["id"]
print(f"已启动运行: {rid}")

# 4. 轮询
for i in range(60):
    hist = call("GET", f"/automations/{wid}/run-history?ownerUserId=admin")
    row = next((r for r in hist if r["id"] == rid), None)
    if row and row.get("status") in ("success", "failed", "canceled"):
        print(f"结果: {row['status']}  steps={row.get('completedSteps')}/{row.get('stepCount')}  failed={row.get('failedSteps')}")
        if row.get("error"):
            print("错误:", row["error"])
        sys.exit(0 if row["status"] == "success" else 1)
    time.sleep(3)
sys.exit("运行超时")
PY
