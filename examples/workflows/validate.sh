#!/usr/bin/env bash
# 校验一个工作流 YAML 是否合法（调用 orchestrator 的 validate-yaml）。
# 用法：examples/workflows/validate.sh path/to/workflow.yaml [workflow.yaml ...]
set -euo pipefail

[ $# -ge 1 ] || { echo "用法: $0 <workflow.yaml> [...]" >&2; exit 1; }

ORCH=$(docker inspect deploy-orchestrator-1 --format '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' 2>/dev/null | awk '{print $1}')
[ -z "$ORCH" ] && { echo "找不到 deploy-orchestrator-1，Rebroid 在运行吗？" >&2; exit 1; }
SECRET=$(docker exec deploy-orchestrator-1 cat /app/secrets/rebroid-shared-secret | tr -d '\n')

for f in "$@"; do
  [ -f "$f" ] || { echo "文件不存在: $f" >&2; exit 1; }
  /usr/bin/python3 - "$ORCH" "$SECRET" "$f" <<'PY'
import sys, json, urllib.request, urllib.error
orch, secret, path = sys.argv[1], sys.argv[2], sys.argv[3]
yaml = open(path, encoding='utf-8').read()
req = urllib.request.Request(
    f"http://{orch}:4100/api/v1/automations/validate-yaml",
    data=json.dumps({"yaml": yaml}).encode(),
    method="POST",
    headers={
        "x-orchestrator-secret": secret,
        "Content-Type": "application/json",
        "x-rebroid-user-id": "admin",
        "x-rebroid-device-user": "admin",
    },
)
try:
    r = urllib.request.urlopen(req, timeout=15)
    d = json.load(r)
    ok = d.get("valid")
    print(f"{path}: {'✅ 合法' if ok else '❌ 非法'} {d.get('errors') or ''}")
    sys.exit(0 if ok else 2)
except urllib.error.HTTPError as e:
    print(f"{path}: HTTP {e.code} {e.read().decode()[:300]}")
    sys.exit(2)
PY
done
