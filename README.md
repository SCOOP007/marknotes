# MarkNotes

> 一个本地优先（local-first）的 Markdown 笔记 Web 应用：实时预览、标签管理、全文搜索，数据全部存在浏览器 `localStorage`，**不上传任何服务器**。

![stack](https://img.shields.io/badge/stack-Vite%20%2B%20TypeScript%20(strict)-blue)
![tests](https://img.shields.io/badge/tests-Vitest-passing-brightgreen)
![license](https://img.shields.io/badge/license-MIT-green)

---

## ✨ 功能 / 玩法

- **实时 Markdown 预览**：左侧编辑，右侧即时渲染。自研零依赖 Markdown 渲染引擎，支持标题、加粗、斜体、行内代码、围栏代码块、链接、有序/无序列表、引用、分割线。
- **标签系统**：每篇笔记可打多个标签，侧边栏自动聚合标签云并按使用频次排序，点击标签即可筛选。
- **全文搜索**：按标题 / 正文 / 标签即时过滤（大小写不敏感）。
- **本地持久化**：所有改动自动保存到 `localStorage`，刷新不丢；首次打开自带一篇欢迎笔记。
- **极简无后端**：纯前端 SPA，零运行时依赖，构建产物可直接丢到任意静态托管。

> 为什么适合写进简历？它展示了清晰的分层架构（引擎 / UI 严格分离）、对 XSS 的安全处理（HTML 转义 + 链接协议白名单）、可测试的核心逻辑（渲染器 + 存储库均有单元测试），以及完整的工程化配置（strict TS / ESLint / Prettier / Vitest）。

---

## 🏗️ 架构

引擎层（纯 TypeScript、零依赖、可在 Node 环境单测）与 UI 层（依赖浏览器的 Vite SPA）严格分离：

```mermaid
flowchart TD
    UI["UI 层 (Vite SPA)"] -->|调用| Engine["引擎层 (pure TS)"]
    UI --> Storage["storage.ts<br/>(localStorage 适配器)"]
    Storage -->|load / save JSON| Engine

    subgraph Engine
        Parser["markdown/parser.ts<br/>renderMarkdown()<br/>转义 + 块/行内解析"]
        Store["notes/store.ts<br/>NoteStore<br/>CRUD / 搜索 / 标签"]
    end

    UI -->|渲染| DOM["index.html + style.css<br/>侧边栏 / 编辑器 / 预览"]
```

| 目录 | 职责 | 是否依赖浏览器 |
| --- | --- | --- |
| `src/engine/markdown/` | Markdown → HTML 渲染器（含 XSS 防护） | 否 |
| `src/engine/notes/` | `NoteStore` 笔记仓库（增删改查 / 搜索 / 标签聚合） | 否 |
| `src/ui/storage.ts` | 唯一的 `localStorage` 读写适配层 | 是 |
| `src/ui/app.ts` | SPA 状态与事件编排（列表 / 搜索 / 筛选 / 编辑） | 是 |
| `src/main.ts` / `index.html` / `style.css` | 入口与样式 | 是 |

**关键设计点**

- 引擎层不碰 `window` / `document` / `localStorage`，因此能在 Node 下跑 Vitest。
- 持久化被收敛到单独适配器，替换成 IndexedDB 或远程 API 不影响引擎。
- Markdown 渲染默认安全：所有原文先 HTML 转义，链接仅允许 `http(s)` / `mailto` / 相对路径，`javascript:` 等协议会被丢弃。

---

## 🚀 如何运行

环境要求：Node.js ≥ 18。

```bash
# 安装依赖
npm install

# 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 运行单元测试
npm test

# 类型检查 + 生产构建
npm run build

# 预览构建产物
npm run preview

# 代码检查 / 格式化
npm run lint
npm run format
```

---

## 🔧 如何扩展

1. **换持久化后端**：实现 `loadNotes()/saveNotes()` 的等价接口（如 IndexedDB、或 fetch 到自己的 API），引擎与 UI 无需改动。
2. **增强 Markdown**：在 `parser.ts` 内增加表格、任务列表、图片、嵌套列表等语法；保持「先转义、后解析」的顺序即可维持安全。
3. **多端同步**：在 `storage.ts` 之上加一个 debounce + 远端同步层（如 GitHub Gist / 自建 API），实现跨设备笔记同步。
4. **导出**：给工具栏加「导出 Markdown / 导出 HTML / 导出 PDF」按钮，直接复用 `renderMarkdown()` 与现有笔记模型。

---

## 📦 如何部署

本项目为零后端纯静态站点，`npm run build` 后 `dist/` 可直接托管：

- **GitHub Pages / Vercel / Netlify / Cloudflare Pages**：把 `dist/` 设为发布目录即可（`vite.config.ts` 已设 `base: './'`，子路径也能正常加载）。
- **任意静态服务器**：`npx serve dist` 或 `python -m http.server` 指向 `dist/`。
- **本地双击**：由于使用相对路径，构建后的 `dist/index.html` 多数情况下可直接用浏览器打开。

---

## 🧪 测试

核心逻辑均有单元测试（`src/**/*.test.ts`），覆盖：

- 渲染器：标题层级、加粗/斜体、行内代码、链接（含危险协议丢弃）、列表、引用、分割线、围栏代码、段落换行。
- 存储库：新增（默认标题 / 时间戳）、更新、删除、按更新时间排序、搜索、按标签筛选、标签聚合。
- XSS 安全：原始 HTML 被转义、`javascript:` 链接不生成锚点。

运行：`npm test`（一次性）或 `npm run test:watch`（监听）。

---

## 📁 目录结构

```
marknotes/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── eslint.config.js
├── .prettierrc.json
├── .gitignore
├── README.md
├── CONTRIBUTING.md
└── src/
    ├── main.ts
    ├── vite-env.d.ts
    ├── style.css
    ├── engine/
    │   ├── markdown/
    │   │   ├── parser.ts
    │   │   └── parser.test.ts
    │   └── notes/
    │       ├── store.ts
    │       └── store.test.ts
    └── ui/
        ├── app.ts
        └── storage.ts
```

---

## 📄 License

MIT
