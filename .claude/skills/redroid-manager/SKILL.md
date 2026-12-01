---
name: redroid-manager
description: 创建、启动、停止、删除 Rebroid 管理的 redroid 实例（带 managed=true 标签，出现在控制台 Apps 页），并拿到 adb 地址用于自动化。当用户要求"起一个 redroid / 安卓实例 / 设备"、"管理 redroid 实例"、"跑 android 自动化测试"时使用。
---

# Rebroid 受管 redroid 管理

通过 `scripts/redroidctl.py` 操作 Rebroid orchestrator API。**创建的实例带
`com.rebroid.managed=true` 标签，会出现在控制台 Apps 页**，可用实时画面、工作流、生命周期。
（手工 `docker run` 的 redroid 没有这个标签，不会出现在 Apps 页。）

## 前置检查

1. Rebroid 服务在运行：
   ```bash
   docker ps --filter name=deploy-orchestrator-1 --format '{{.Status}}'
   ```
   若未运行，按 `REBROID.md` 启动（`~/.docker/cli-plugins/docker-compose -f deploy/compose.yaml -f deploy/compose.no-ocr.yaml up -d`）。
2. `binder_linux` 已加载：`lsmod | grep binder_linux`。没有就 `sudo modprobe binder_linux devices="binder,hwbinder,vndbinder"`。
3. 脚本默认从 `deploy-orchestrator-1` 读取地址和密钥；如需覆盖，设
   `REBROID_ORCHESTRATOR_URL` / `REBROID_SHARED_SECRET` / `REBROID_OWNER`。

## 常用命令

所有命令在仓库根目录执行（`cd /sata16T/farong/toy/RedDroidFarm/rebroid`）。

```bash
# 列出受管实例
./scripts/redroidctl.py list

# 创建实例并等到 running（推荐加 --wait）
./scripts/redroidctl.py create --name exp-2 --memory 2048 --cpus 2 --wait
#   可选：--image redroid/redroid:14.0.0-latest（默认 14）、--inactivity 900（空闲超时秒）
#   可选：--json 输出完整 JSON

# 生命周期
./scripts/redroidctl.py start  exp-2 --wait
./scripts/redroidctl.py stop   exp-2 --wait
./scripts/redroidctl.py recreate exp-2 --wait   # 重建容器（数据卷保留，容器内临时数据丢失）

# 查看状态 / 拿 adb 地址
./scripts/redroidctl.py status exp-2
./scripts/redroidctl.py adb    exp-2      # 打印 "adb connect <ip>:5555"

# 删除（默认连数据卷一起删；--keep-data 保留数据卷）
./scripts/redroidctl.py remove exp-2
./scripts/redroidctl.py remove exp-2 --keep-data

# 看可用镜像
./scripts/redroidctl.py images
```

`<name-or-id>` 可以是实例名、完整 id，或唯一的 id 前缀。

## 典型自动化流程

```bash
# 1. 创建并等待就绪
./scripts/redroidctl.py create --name auto-1 --wait --json

# 2. 取 adb 地址（注意：非交互 shell 的 PATH 可能没有 adb，用绝对路径）
ADB=${ADB:-/home/farong/hdd/android/sdk/platform-tools/adb}
SERIAL=$(./scripts/redroidctl.py adb auto-1 | sed -E 's/.*adb: ([^ ]+).*/\1/')
"$ADB" connect "$SERIAL"

# 3. 用 uiautomator2 等驱动（在 redroid 上 app_start 必须显式传 activity）
python3 - <<'PY'
import uiautomator2 as u2
d = u2.connect("SERIAL_PLACEHOLDER")
d.app_start("com.android.settings", activity=".Settings", wait=False)
print(len(d.dump_hierarchy()))
PY

# 4. 用完删除
./scripts/redroidctl.py remove auto-1
```

## 关键事实（避免踩坑）

- **app 启动**：redroid 上 `uiautomator2.app_start(pkg)` 默认走 monkey 会失败；必须传
  `activity=`，或用 `am start -W -n pkg/activity`。
- **adb 连接**：实例的 adb 只在容器网络内（`172.x.x.x:5555`）。宿主机可直接 `adb connect`；
  若要通过 display-sidecar 跑工作流，需先
  `docker exec rebroid-display-sidecar adb connect <ip>:5555`（`run.sh` 会自动做）。
- **a11y 层级**：`waitForText`/`tapText` 依赖 a11y，redroid 上要求 app 完全在前台；
  刚启动时可能 `hierarchy_unavailable`。先 `android.wait` 2–3 秒，或改用
  `key/wait/adbShell/screenshot`（最稳）。
- **副作用**：每创建/启动一个 redroid，宿主机 `/proc/sys/kernel/modprobe` 会被清空
  （redroid issue #932）。恢复：
  ```bash
  docker run --rm --privileged -v /proc/sys:/hostproc/sys alpine:3.20 \
    sh -c 'echo -n "/sbin/modprobe" > /hostproc/sys/kernel/modprobe'
  ```
- **`kind` 必填 `managed`**，脚本已处理。创建 body 必须带 `ownerUserId`（脚本默认 `admin`）。

## 跑 YAML 工作流

若需要跑测试工作流，用 `examples/workflows/run.sh <yaml> <device-name>`（自动连接 sidecar adb、
创建并运行工作流、轮询结果）。示例见 `examples/workflows/README.md`。

## 失败排查

| 现象 | 处理 |
|---|---|
| `找不到容器 deploy-orchestrator-1` | Rebroid 没启动，或容器名不同（设 `REBROID_ORCHESTRATOR_CONTAINER`） |
| `HTTP 401` | 共享密钥不对；确认 `docker exec deploy-orchestrator-1 cat /app/secrets/rebroid-shared-secret` |
| 创建后一直 `provisioning` | `binder_linux` 未加载；查 `docker logs` 和 `dmesg` |
| `adb: 容器未运行` | 先 `start` |
| 工作流 `ADB API is not reachable` | sidecar 丢了 adb 连接，`docker exec rebroid-display-sidecar adb connect <ip>:5555` |
