# From API to Agent

   **从第一条 HTTP 请求开始，逐步写出一个 Agent。**

[![Build course site](https://github.com/ikunycj/From-API-to-Agent/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/ikunycj/From-API-to-Agent/actions/workflows/build.yml)
[![Vue 3](https://img.shields.io/badge/Vue-3-4FC08D?logo=vue.js&logoColor=fff)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)

这是一个中文、动手实践的 Agent 学习项目。课程从原始 HTTP 请求开始，让你逐步接管模型交互、工具回传和执行循环，先写出 Pi 风格的 Agent Core，再在进阶篇把能力组织成 DSH 风格的插件。

🌐 在线课程：[agent.xiaoba.blog](https://agent.xiaoba.blog/)

首页点「开始学习」进入第 01 章。也可以先在「拆开一次 Agent Loop」里逐步查看代码和消息，再进第 12 章实验，比较允许和拒绝读取的结果。

点击学习路线中的三只小八，可跳到对应的目录分组。目录支持按基础篇、进阶篇或互动实验筛选。每章答对随堂题并勾完验收清单后，目录会标记为「已完成」。

## 课程路线

全程围绕同一个调研任务展开。你会先独立完成调研，再逐步把资料搜索、阅读、判断和交付交给 AI 与自己编写的程序。

| 章节 | 学习阶段 | 主要变化 |
| --- | --- | --- |
| 01 | 手工调研 | 自己搜索资料、核对来源并写报告，留下对照基线 |
| 02–08 | 让 AI 帮忙读材料 | 从 HTTP 请求与消息开始，观察模型生成、流式响应和解析 |
| 09–11 | 亲手充当工具 | 手动读取模型的工具请求并回传结果 |
| 12–18 | Pi 风格 Agent Core | 把工具调用、状态管理和执行循环交给本地程序 |
| 19–24 | DSH 风格插件与半自动调研 | 将模型、工具和会话能力拆成可组合的模块 |
| 25–32 | 独立调研与交付 | 让 Agent 自主调研并生成可核对的报告 |

完整章节安排和最终验收目标见[课程设计](docs/design/course-design.md)与[用户需求](docs/design/user-requirements.md)。

## 当前项目内容

- **交互课程工作台**：提供 32 章导航、章节内容、随堂题和自查清单，学习进度保存在当前浏览器。
- **浏览器实验**：第 02–12 章提供互动实验。大部分实验使用固定报文和本地解析；第 02 章还可连接免密的本机 Chat Completions 兼容服务。
- **终端示例**：第 02 章用 `curl` 发请求，第 08 章解析模型响应，第 12 章加入文件读取与工具循环。
- **可检查的学习结果**：从第一章的手工调研记录，到最后一章的 Agent 报告，使用同一任务观察自动化边界如何变化。

课程页面目前以教学实验和模拟流程为主。除文中注明的终端示例外，网页不会代替你发起带密钥的远程模型请求，也不会直接读取本地文件。

## 快速开始

需要 Node.js 22 或更新版本。克隆项目并启动本地课程站点：

```bash
git clone https://github.com/ikunycj/From-API-to-Agent.git
cd From-API-to-Agent
npm ci
npm run dev
```

打开终端显示的本地地址。运行类型检查和静态构建：

```bash
npm run typecheck
npm run build
```

静态站点输出到 `web/.vitepress/dist/`。项目使用 Vue 3、TypeScript、VitePress、Tailwind CSS 和 Element Plus。

## 运行终端示例

从项目根目录运行。离线演示使用固定报文，不需要 API 密钥，也不会连接外部模型：

```bash
node examples/ch08-json/main.mjs --demo
node examples/ch12-agent-loop/main.mjs --demo
```

| 示例 | 做什么 | 运行方式 |
| --- | --- | --- |
| [第 02 章：第一条 HTTP 请求](examples/ch02-http-request/README.md) | 用 `curl` 查看请求和响应 | 真实请求需要 curl 8.3+ 及服务配置 |
| [第 08 章：解析调研结论](examples/ch08-json/README.md) | 解析 Chat Completions 响应并检查字段 | `node examples/ch08-json/main.mjs --demo` |
| [第 12 章：接管文件读取](examples/ch12-agent-loop/README.md) | 手动授权后读取允许的项目文档，并回传工具结果 | `node examples/ch12-agent-loop/main.mjs --demo` |

第 08、12 章的程序需要 Node.js 22+，无需安装额外依赖。运行相关测试：

```bash
node --test examples/ch08-json/client.test.mjs examples/ch12-agent-loop/loop.test.mjs
```

## 真实 API 请求与数据边界

真实请求需要你自己选择并信任 Chat Completions 兼容服务，在终端配置 `OPENAI_BASE_URL`、`OPENAI_MODEL` 和 `OPENAI_API_KEY`。示例从环境变量读取密钥，避免把它写进脚本或提交记录。模型服务可能对请求计费。

第 02 章网页实验只支持免密本机服务，服务还需要允许当前网页来源跨域访问。终端示例的真实模式会向配置的服务发送请求。第 12 章会在你逐次确认后读取 `README.md` 或 `docs/design/course-design.md`，并把获批文件的全文放进后续请求。请先检查文件内容与目标服务地址。

## 参与改进

欢迎通过 GitHub [Issues](https://github.com/ikunycj/From-API-to-Agent/issues) 报告课程问题、示例错误或改进建议，也欢迎提交 Pull Request。涉及课程路线的改动请同步检查[课程设计](docs/design/course-design.md)，涉及示例行为的改动请运行相应测试。

## 许可证

当前仓库尚未添加 `LICENSE` 文件，代码和课程内容的再使用、修改与分发条款尚未在仓库中声明。
