# 测试工作流示例（YAML）

Rebroid 的工作流可以用 YAML 编写，格式是 `rebroid.io/automation/v2`。
在控制台 **Automations → New workflow → Edit YAML** 里可直接粘贴，或调用 API 校验/创建。

## 最小结构

```yaml
apiVersion: rebroid.io/automation/v2
kind: AndroidAutomation
metadata:
  name: 工作流名称
  description: 可选说明
  tags:
    - name: smoke
      color: '#22c55e'
spec:
  steps:
    - id: 唯一步骤ID
      uses: android.launchPackage
      with:
        packageName: com.android.settings
        requireSuccess: true
```

- `apiVersion` 必须是 `rebroid.io/automation/v2`，`kind` 必须是 `AndroidAutomation`。
- `spec.steps` 至少一步；每个步骤 `id` 唯一。
- 普通步骤：`uses`（命令）+ `with`（参数）。
- 控制流步骤：`type: condition | switch | repeat`。

## 可用命令（`uses`）与参数

| uses | 参数（with） |
|---|---|
| `android.launchPackage` | `packageName`, `timeoutMs?`, `requireSuccess?` |
| `android.waitForText` | `text`, `match?`(exact/contains), `timeoutMs?`, `intervalMs?` |
| `android.tapText` | 同 `waitForText`（找到后点击其中心） |
| `android.tap` | `x`, `y`（像素） |
| `android.tapNormalized` | `x`, `y`（0–1 归一化） |
| `android.swipe` | `x1,y1,x2,y2`, `durationMs?` |
| `android.inputText` | `text` |
| `android.key` | `key`（如 `KEYCODE_HOME`、`KEYCODE_BACK`） |
| `android.wait` | `durationMs` |
| `android.screenshot` | 无 |
| `android.adbShell` | `command`, `timeoutMs?` |
| `android.rotateDisplay` | `orientation` |
| `android.openSystemSettings` | `screen?` |
| `android.getSetting` | `namespace`(system/secure/global), `key` |
| `android.listPackages` | `query?`, `includeSystem?`, `maxResults?` |
| `android.pushFile` / `pullFile` / `listFiles` / `deleteFile` / `fileExists` | 见 schema |
| `android.getClipboard` / `setClipboard` | — |
| `ai.run` | `prompt` 等（需启用 AI） |

## 控制流

```yaml
# 条件
- id: check
  type: condition
  condition:
    groups:
      - conditions:
          - value: { source: stepOutput, stepId: someStep, outputKey: someKey }
            operator: equals          # equals / contains / isTrue / greaterThan ...
            compare: { source: literal, value: 'x' }
  then:
    - id: ok
      uses: android.screenshot
      with: {}
  else:
    - id: fail
      uses: android.screenshot
      with: {}

# 重复
- id: loop
  type: repeat
  count: 3
  maxIterations: 3
  steps:
    - id: s
      uses: android.screenshot
      with: {}
```

`value` / `compare` 的值引用支持：
- `{ source: literal, value: ... }`
- `{ source: runContext, key: device.id }`（可用 key 见后端 `run-context-outputs`）
- `{ source: stepOutput, stepId: xxx, outputKey: yyy }`

## 校验 / 运行

```bash
# 校验（只检查格式，不执行）
examples/workflows/validate.sh examples/workflows/smoke-launch-settings.yaml

# 创建并运行（在 exp-1 上），自动等结果
examples/workflows/run.sh examples/workflows/smoke-launch-settings.yaml exp-1
```

## redroid 上的注意事项

- **`waitForText` / `tapText` 依赖 a11y 层级**，在 redroid 上要求 app 完全在前台且层级已就绪。
  刚启动时可能返回 `hierarchy_unavailable` 导致步骤超时。建议在 `launchPackage` 后先
  `android.wait` 2–3 秒再操作文字。
- **只用 `key`/`wait`/`adbShell`/`screenshot` 的工作流最稳**（不依赖 a11y），推荐作为冒烟测试。
- display-sidecar 重启后会丢失到实例的 adb 连接；`run.sh` 会自动 `adb connect` 一次。
  手动修复：`docker exec rebroid-display-sidecar adb connect <实例IP>:5555`。

校验失败会返回具体错误，例如
`spec.steps[3].condition.groups[0].conditions[0].value.outputKey "found" is not available on step ...`。

## 示例文件

- `smoke-launch-settings.yaml`：启动设置 → 等待文字 → 截图（最小冒烟测试）
- `settings-tap-search.yaml`：启动设置 → 等待 → 点击 "Search" → 截图
