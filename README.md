# From API to Agent

**从一个 API 到一个智能体**

其他开源项目怎样教人从大模型 API 写出 Agent？哪些做法能改进这门课？

第一章，你会亲手完成一次调研，留下报告和操作记录。接下来，从第一条 `curl` 请求开始，把自己做过的步骤逐个交给程序。最后一章，由自己写的 Agent 独立完成调研，把报告保存到 `docs/research.md`。打开两份报告，看看哪些结论经得起原文核对。

## 学习路线

| 章节 | 同一个任务做四次 | 谁来找资料、做决定和交付 |
| --- | --- | --- |
| 01 | 人手动 | 自己读文档、搜项目、查示例、写报告，记录操作过程 |
| 02–11 | 问 AI 再手动 | AI 建议搜索词、分析材料和起草报告，你亲自查找、核实并保存 |
| 12–24 | AI 半自动 | 程序读文件、搜索和打开网页，你选来源、决定是否补查，确认后由程序保存 |
| 25–32 | Agent 全自动 | 你在开始时授权，Agent 自主调研、比较和写入，你在最后验收 |

基础篇到第 18 章，写出能管理消息、调用工具、报告进度的 Pi 风格 Agent Core。进阶篇从第 19 章开始，参考 DeepSeek Harness（`dsh`），把模型、工具、会话和循环做成插件，让同一套代码支持半自动与全自动调研。

## 从哪里开始

先读[调研任务与验收标准](docs/design/user-requirements.md)，再看[完整课程目录](docs/design/course-design.md#三完整课程目录)和[请求与工具回传示例](docs/design/course-design.md#四最值得做的差异化)。课程工作台已经提供 32 章目录、章节切换、随堂题、课后自查和本地进度保存。第 02–12 章提供互动实验，覆盖第一条请求、多轮消息、生成控制、流式拼接、响应解析、工具回传和 Agent Loop。

## 启动交互课程

项目使用 Vue 3、TypeScript、VitePress、Tailwind CSS 和 Element Plus。

```bash
npm install
npm run dev
```

开发服务器启动后打开终端显示的地址，网址末尾加 `#02` 可直达第一条请求。运行 `npm run typecheck` 检查类型，`npm run build` 生成静态站点 `web/.vitepress/dist/`。

第 02 章默认使用模拟报文。选择「本机模型」，填写免密服务基址（如 `http://127.0.0.1:11434/v1`）和已加载的模型名，点击「发送到本机」才会请求回环地址。服务需支持 Chat Completions 并允许当前页面来源跨域访问。网页不接收 API 密钥，不直接读硬盘，不持久化请求和响应。第 03–12 章用固定报文、浏览器本地解析和手动输入做实验。

## 在终端运行课程示例

从仓库根目录运行。第 08、12 章需要 Node.js 22+，`--demo` 无需密钥，也不联网。

```bash
node examples/ch08-json/main.mjs --demo
node examples/ch12-agent-loop/main.mjs --demo
```

| 章节 | 实验与运行说明 |
| --- | --- |
| [02 · 第一条 HTTP 请求](examples/ch02-http-request/README.md) | 使用 curl 8.3+ 发送真实请求，对照两组搜索词 |
| [08 · 解析调研结论](examples/ch08-json/README.md) | 分别解析外层响应和 `message.content`，比较正常、普通文本和缺少来源的情况 |
| [12 · 文件读取与循环](examples/ch12-agent-loop/README.md) | 模拟模式也会在你输入 `y` 后真实读取本仓库的 README，回车或拒绝会停止 |

使用真实服务前，在终端设置 `OPENAI_BASE_URL`（含 `/v1`）、`OPENAI_MODEL` 和 `OPENAI_API_KEY`。第 08、12 章去掉 `--demo` 后发送真实请求，可能产生费用。第 12 章仅允许读取 `README.md` 和 `docs/design/course-design.md`，逐次授权后将获批全文随请求发到指定服务。请先核对目标地址和文档内容。
