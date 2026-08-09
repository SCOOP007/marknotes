# Contributing to MarkNotes

感谢你考虑为 MarkNotes 做贡献！本文件约定了本仓库的编码规范与协作流程。

## 技术栈与约定

- **语言**：TypeScript，`strict` 模式开启（`tsconfig.json`）。
- **构建/开发**：Vite；**测试**：Vitest；**检查**：ESLint + Prettier。
- **分层原则（重要）**：
  - `src/engine/**` 必须是**纯逻辑、零依赖、不触碰浏览器 API**，以便在 Node 下单测。
  - `src/ui/**` 负责 DOM、事件与持久化。所有 `localStorage` 访问集中在 `src/ui/storage.ts`。
  - 引擎层与 UI 层通过明确的函数 / 类接口通信，不要互相越界。

## 本地开发

```bash
npm install
npm run dev      # 开发服务器
npm test         # 运行单元测试
npm run build    # tsc --noEmit + vite build
npm run lint     # ESLint
npm run format   # Prettier 写回
```

## 编码规范

1. **类型安全**：开启 `strict`，避免 `any`（确有必要时在 PR 中说明）。
2. **命名**：变量/函数小驼峰，类型/接口大驼峰；文件名 `kebab-case.ts`。
3. **格式**：由 Prettier 统一（单引号、分号、100 列、2 空格缩进）；提交前请运行 `npm run format`。
4. **安全**：任何渲染用户输入到 HTML 的路径，必须先做 HTML 转义，链接仅允许安全协议（`http(s)` / `mailto` / 相对路径）。
5. **测试**：引擎层（解析器、存储库）的改动必须配套或更新单元测试；保持 `npm test` 全绿。
6. **提交信息**：使用清晰的祈使句，如 `feat: 支持任务列表语法`、`fix: 修复空标签过滤崩溃`。

## PR 流程

1. Fork 并创建特性分支（`feat/xxx` 或 `fix/xxx`）。
2. 确保 `npm run lint`、`npm test`、`npm run build` 全部通过。
3. 在 PR 描述中说明改动动机与测试方法。

## 行为准则

保持友善、就事论事；对他人的代码给出可执行的改进建议而非单纯否定。
