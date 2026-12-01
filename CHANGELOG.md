# 更新日志

本项目基于 [Rebroid](https://github.com/maeek/rebroid) 的自维护 fork。格式参考
[Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

### 新增
- 界面多语言（i18n）基础设施，默认简体中文，可在 设置 → 外观 → 语言 切换中英文。
  新增 `apps/web/src/shared/model/i18n/`（`locale.ts` / `messages.ts` / `translate.ts` /
  `locale-context.tsx` / `server.ts`），根布局挂载 `LocaleProvider` 并写入 `<html lang>`。
  服务端组件用 `getServerT()` 读取 cookie 语言。
- `CLAUDE.md`：项目约定（全量 i18n + 默认中文、CHANGELOG 规则）。
- `SECURITY-AUDIT.md`：防御性安全审计结论（未发现后门/隐藏外传）。

### 变更
- 新增 `scripts/redroidctl.py`：通过 orchestrator API 管理受管 redroid 的命令行工具
  （list/create/start/stop/recreate/remove/status/adb/images），创建的实例带
  `com.rebroid.managed=true`，会出现在控制台 Apps 页。
- 新增 `.claude/skills/redroid-manager/SKILL.md`：供 AI agent 按指示创建/管理 redroid 的 skill。
- 新增 `examples/workflows/`：YAML 工作流测试脚本示例（冒烟、文字点击、repeat/shell）、
  `validate.sh`（校验 YAML）、`run.sh`（创建并运行并等待结果）、`README.md`（格式与命令说明）。
- **全量 i18n**：将约 260 个界面组件（`apps/web/src` 下几乎所有 `.tsx`）的可见文案接入
  `t()`，中文字典约 1240 条。覆盖登录、导航、应用、设备、自动化/工作流、平台、
  设置（用户/组/审计/投屏/AI/渲染）等全部主要页面。未收录的文案自动回退英文。
- 约 80 个原本无 `'use client'` 的 UI 组件补上该指令（它们使用 hook，由客户端组件渲染）。

### 修复
- 首个管理员无法创建导致登录报 "Could not sign in"：`apps/web/docker-entrypoint.sh`
  去掉 `INITIAL_ADMIN_PASSWORD` 导出对空数据库的依赖。
- 局域网 IP 访问报 421：`deploy/.env` 增加 `REBROID_PUBLIC_HOSTS` / `REBROID_TLS_HOSTS`
  / `DISPLAY_WEBRTC_ICE_HOST`。

### 安全
- 本地化构建补丁：Go 用 goproxy.cn、pip 用清华源、scrcpy 包改为本地预下载（详见 SECURITY-AUDIT.md）。

## [2026-11-30] 初版 fork

### 新增
- fork 到 `growvv/rebroid`，重排 remote（`origin`=fork，`upstream`=maeek/rebroid）。
- `deploy/compose.no-ocr.yaml`（不部署 OCR/AI 识屏）、`deploy/.env.example`。
- 本地化构建：GOPROXY 镜像、PyPI 镜像、scrcpy 预下载。
