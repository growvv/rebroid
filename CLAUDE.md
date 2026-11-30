# 项目约定（Claude 工作规则）

本仓库是 Rebroid 的自维护 fork，面向中文用户。以下规则对所有改动生效。

## 1. 全量 i18n，默认简体中文

**所有面向用户的界面文案都必须可翻译，默认显示简体中文。**

- 文案基础设施在 `apps/web/src/shared/model/i18n/`：
  - `locale.ts`：语言列表，`defaultLocale = 'zh-CN'`。
  - `messages.ts`：`zhCN` 字典，**key 是英文原文**，值是中文。
  - `translate.ts`：按 key 查字典，找不到就回退显示英文原文。
  - `locale-context.tsx`：`LocaleProvider` + `useT()` / `useLocale()`，挂在根布局。

- 写新界面时：
  1. 组件里 `import { useT } from '@/shared/model/i18n/locale-context'`，函数体 `const t = useT()`。
  2. 所有可见文案用 `t('English source')` 包起来；带插值用 `t('Use at least {n} characters.', { n })`。
  3. 在 `messages.ts` 的 `zhCN` 里补上对应中文。**英文原文 + 中文都要有**，不允许只写中文硬编码。
- 服务端组件（非 `'use client'`）不能直接用 `useT()`；把文案下沉到客户端组件，或通过 props 传入已翻译的字符串。
- 新增或修改界面后，运行 `tsc --noEmit`、`prettier --check`、相关 vitest；确认中文默认可用、切到 English 也正常。
- 不要在代码里硬编码中文 UI 文案（中文只放在 `messages.ts`）。

## 2. 每次有实质性改动，记录到 CHANGELOG.md

- 只要改动影响功能、行为、配置、依赖或用户可见内容，就在 `CHANGELOG.md` 的 `## [Unreleased]` 下追加一条。
- 分类用 `### 新增 / 变更 / 修复 / 安全`。
- 每条写清「做了什么 + 为什么 + 涉及的文件/提交」，一句话能看懂。
- 纯格式、拼写、注释的小改可不记。

## 3. 其他既有约定

- 遵循根 `AGENTS.md` 与各子目录 `AGENTS.md`（尤其 `apps/web/AGENTS.md` 关于新版 Next.js 的说明）。
- 保持 TypeScript 严格；在边界校验不可信输入。
- 改动后运行所属 workspace 的检查；跨应用改动用根 `pnpm check`。
- 部署与运维细节见 `REBROID.md`；安全审计结论见 `SECURITY-AUDIT.md`。
