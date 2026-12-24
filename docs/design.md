# 从一次 HTTP 请求到一个完整的 AI Agent

整个项目围绕同一个大模型 API 展开。从一条能跑通的请求出发，每次只解决上一个版本暴露出来的问题。学习者可以逐轮检查请求、响应和本地程序的变化，亲手把一次问答演化成能执行多步任务的 Agent。

## 一、网上有类似的项目吗？

以下五份资料覆盖了这条路线的不同阶段。契合度按它们与「从 API 请求逐步构建 Agent」这一教学目标的接近程度判断。

| 项目 | 主要内容 | 契合度 |
| --- | --- | --- |
| [xesam/from-chat-to-agent](https://github.com/xesam/from-chat-to-agent) | 从单次 API 调用逐步实现对话、工具、Agent Loop、MCP、Skills 和上下文压缩 | 极高 |
| [hyyhf/agent-book-code](https://github.com/hyyhf/agent-book-code) | 从 API 参数、流式输出和函数调用开始，逐版本构建编程 Agent | 极高 |
| [How to Build an Agent](https://ampcode.com/notes/how-to-build-an-agent) | Thorsten Ball 用不到 400 行 Go 代码，逐步实现一个编程 Agent | 高 |
| [shareAI-lab/learn-claude-code](https://github.com/shareAI-lab/learn-claude-code) | 从 Agent Loop 开始，逐步实现工具、权限、记忆和子 Agent 等机制 | 高 |
| [datawhalechina/hello-agents](https://github.com/datawhalechina/hello-agents) | 系统讲解智能体理论、经典范式、框架和工程实践 | 中等 |

前两个项目各有一个适合放在一起学习的例子。

- [from-chat-to-agent 的 v2_with_functions.py](https://github.com/xesam/from-chat-to-agent/blob/main/code/v2_with_functions.py) 用提示词约定 JSON 格式，程序从模型输出中提取并解析函数调用。
- [agent-book-code 的 minimal_agent_loop.py](https://github.com/hyyhf/agent-book-code/blob/main/chapter02/minimal_agent_loop.py) 通过 `tools` 声明工具，读取 `tool_calls`，再用 `tool_call_id` 将结果关联到对应的调用。

可以让学习者用两种方式完成同一个任务，比较模型如何表达调用意图、程序需要解析什么，以及引入原生 Function Calling 后仍须自己完成哪些工作。

以上比较依据公开文档和部分示例源码，未逐一运行这些项目。

## 二、项目构想

采用问题驱动、渐进演化的教学方式。每一章先让学习者亲眼看到上一版的局限，再引入能解决它的参数、数据结构或执行逻辑。

```text
一次 HTTP 请求
    ↓
单轮问答
    ↓
多轮对话
    ↓
角色与行为控制
    ↓
结构化输出
    ↓
手动实现工具调用
    ↓
原生 Function Calling
    ↓
Agent Loop
    ↓
上下文工程
    ↓
记忆与知识检索
    ↓
MCP / Skills
    ↓
SubAgent / Multi-Agent
    ↓
完整的 Agent Harness
```

这条路线借鉴了大模型应用的发展历程。章节按学习所需的前置知识排列，技术实际出现的时间顺序可能不同。

## 三、课程设计

以 `POST /v1/chat/completions` 风格的接口为起点。前期直接使用 `curl` 和原始 JSON，方便逐个观察请求字段。具体参数、取值范围和功能支持以选定服务商及模型的文档为准。

| 章节 | 遇到的问题 | 引入的技术或参数 |
| --- | --- | --- |
| 01 | 如何让大模型回答问题？ | `model`、`messages` |
| 02 | 为什么同一个问题每次的回答都可能不同？ | `temperature`、`top_p` |
| 03 | 为什么回答到一半就结束了？ | 输出 Token 限制、`finish_reason` |
| 04 | 为什么要等这么久才能看到回答？ | `stream`、服务器发送事件（SSE） |
| 05 | 为什么模型记不住上一句话？ | 维护 `messages` 历史 |
| 06 | 如何给模型指定角色和行为规则？ | System Prompt |
| 07 | 如何让程序读取模型的回答？ | JSON、结构化输出（Structured Outputs） |
| 08 | 模型为什么不知道我的本地文件？ | 手动提供上下文 |
| 09 | 能否让模型主动要求读取文件？ | 用提示词模拟工具调用 |
| 10 | 模型输出的工具格式不稳定怎么办？ | `tools`、`tool_choice` |
| 11 | 如何将工具执行结果告诉模型？ | `tool_calls`、`tool_call_id` |
| 12 | 一次工具调用无法完成任务怎么办？ | Agent Loop、ReAct |
| 13 | 如何让模型处理复杂任务？ | 任务规划（Planning）、待办清单（Todo List） |
| 14 | 对话越来越长怎么办？ | 上下文裁剪、压缩、缓存 |
| 15 | 如何跨会话记住信息？ | 记忆（Memory）、持久化 |
| 16 | 如何使用大量外部知识？ | 检索增强生成（RAG）、向量检索 |
| 17 | 每接入一个工具都要重新开发吗？ | 模型上下文协议（MCP） |
| 18 | 如何让模型掌握可复用的专业流程？ | Skills |
| 19 | 如何避免复杂任务互相干扰？ | 子智能体（SubAgent）、上下文隔离 |
| 20 | 如何控制权限、成本和执行质量？ | Agent 运行环境（Harness）、Hooks、Tracing、Eval |

## 四、最值得做的差异化

### 1. 始终展示原始 API 请求的变化

第一轮只告诉模型自己的名字。下面是示意请求体，`example-model` 是占位符，回复和工具结果均为模拟数据。

```json
{
  "model": "example-model",
  "messages": [
    {"role": "user", "content": "我叫小明"}
  ]
}
```

假设模型回复「你好，小明！」。第二轮如果只发送「我叫什么？」，在没有服务端会话状态的情况下，模型无法从这次请求得知上一轮提供的名字。

把上一轮的用户消息和模型回复一起放进第二次请求，观察它现在能看到什么。

```diff
 {
   "model": "example-model",
   "messages": [
-    {"role": "user", "content": "我叫小明"}
+    {"role": "user", "content": "我叫小明"},
+    {"role": "assistant", "content": "你好，小明！"},
+    {"role": "user", "content": "我叫什么？"}
   ]
 }
```

这里的短期记忆来自客户端保存并重新发送的对话历史。删掉第一条消息，再看看模型能否从助手的回复里找到名字。要让它彻底失去这条线索，还要删掉哪条消息？

接下来换一个任务，让模型查询北京的天气。客户端在请求中声明可用的函数及参数。

```diff
 {
   "model": "example-model",
-  "messages": [{"role": "user", "content": "北京天气怎么样？"}]
+  "messages": [{"role": "user", "content": "北京天气怎么样？"}],
+  "tools": [{
+    "type": "function",
+    "function": {
+      "name": "get_weather",
+      "description": "查询指定城市的当前天气",
+      "parameters": {
+        "type": "object",
+        "properties": {"city": {"type": "string"}},
+        "required": ["city"]
+      }
+    }
+  }],
+  "tool_choice": "auto"
 }
```

如果模型选择调用 `get_weather`，程序读取返回的函数名和参数，执行查询。下一次请求保留工具声明，并把下面两条消息追加到 `messages`。此处仅展示消息列表的变化。

```diff
 "messages": [
-  {"role": "user", "content": "北京天气怎么样？"}
+  {"role": "user", "content": "北京天气怎么样？"},
+  {
+    "role": "assistant",
+    "content": null,
+    "tool_calls": [{
+      "id": "call_123",
+      "type": "function",
+      "function": {"name": "get_weather", "arguments": "{\"city\":\"北京\"}"}
+    }]
+  },
+  {"role": "tool", "tool_call_id": "call_123", "content": "晴，25℃"}
 ]
```

注意两处相同的 `call_123`。助手消息里的 `id` 标识一次调用，工具消息里的 `tool_call_id` 说明这条结果属于哪次调用。模型读到结果后，可以直接回答，也可以提出下一次调用。

以 DeepSeek 的 Chat Completions 接口为例，可对照官方的[多轮对话](https://api-docs.deepseek.com/zh-cn/guides/multi_round_chat/)和[工具调用](https://api-docs.deepseek.com/zh-cn/guides/tool_calls/)文档。以上示例聚焦消息结构，实际回传时应遵循所用模型和模式对助手消息字段的要求。

### 2. 让学习者亲手充当一次 Agent

先不写自动执行工具的代码。准备一个只含练习文件的目录，使用 `curl` 和终端手动完成一次任务。

1. 提出问题「帮我看看当前目录下有哪些项目，分别是做什么的？」
2. 在请求中声明能列出目录的 `list_files` 和能读取说明文件的 `read_file`。
3. 查看模型返回的工具名、参数和调用 ID。
4. 在练习目录中手动完成对应操作，记录真实结果。
5. 把助手的调用请求和自己的执行结果一起填入下一次请求。
6. 观察模型根据文件列表决定读取哪些说明文件。
7. 重复上述过程，直到模型给出最终回答。记录这一轮为什么可以停止。

回看刚才的操作，哪些步骤每轮都一样？把发送请求、保存消息、执行工具和判断是否继续这几步写成循环，就得到一个最小的 Agent。

### 3. 将 API 参数和 Agent 机制区分开来

持续补全 API 参数，并不会自然产生 Agent。随着项目演进，可以把每次新增的能力归到三个层次。

| 层次 | 负责的事情 | 在天气示例中做了什么 |
| --- | --- | --- |
| 模型 API | 文本生成、采样、推理、提出工具调用请求 | 返回函数名、城市参数和调用 ID |
| 上下文管理 | 组织对话历史、提示词、知识、记忆和工具结果 | 保存问题、调用请求和匹配的天气结果 |
| Agent 运行程序 | 执行工具、循环决策、权限控制、任务管理和终止条件 | 调用天气函数，发起下一轮请求，决定何时结束 |

到了后期，底层 API 的请求结构可能几乎没有变化。程序通过改变每轮提供的信息、允许的操作及执行方式，就能处理更复杂的任务。

## 五、可视化学习项目

计划提供一个可交互的网页，将学习者看到的对话、程序执行的动作和实际发送的请求并排展示。

```text
┌────────────────┬────────────────────┬──────────────────────┐
│ 学习章节       │ 对话与操作区       │ 原始 API 报文        │
├────────────────┼────────────────────┼──────────────────────┤
│ 01 单次请求    │ 用户输入           │ Request JSON         │
│ 02 多轮对话    │ 模型回复           │ Response JSON        │
│ 03 工具调用    │ 工具执行           │ 参数变化 Diff        │
│ 04 Agent       │ 执行过程           │ Token 消耗           │
│ ...            │                    │ 上下文变化           │
├────────────────┴────────────────────┴──────────────────────┤
│ 上一步请求      下一步请求      自动执行      重置         │
└────────────────────────────────────────────────────────────┘
```

学习者可以在每次请求前暂停，修改参数、删除历史消息、手动填写工具结果，或逐步执行 Agent Loop。可以安排三组对照实验。

| 实验 | 修改什么 | 观察什么 |
| --- | --- | --- |
| 对话记忆 | 先删掉自我介绍，再删掉引用姓名的助手回复 | 还有哪条消息能让模型知道名字？ |
| 工具回传 | 保留调用请求，删除对应的工具结果 | 接口是否拒绝请求？如果拒绝，原始错误说明了什么？ |
| 上下文增长 | 对同一段历史分别开启和关闭压缩 | 每轮输入 Token 如何变化？压缩后保留了哪些事实？ |

在第一节调研的项目中，尚未看到同时围绕原始 HTTP 报文、参数演化、交互实验和逐步构建 Agent 展开教学的完整实现。这一观察仅限于本次查阅的资料。

## 六、项目建议

项目英文名为 **From API to Agent**，中文名为 **《从一个 API 到一个智能体》**。

第一阶段只用一个接口、一个模型和一套持续演进的代码，完成第 01 至 12 章。学习者应当能用 `curl` 手动走完一次工具调用，再让程序自动完成同样的多步任务，并解释每一轮请求为什么发生、带上了哪些消息、又为什么停止。

后续再引入不同厂商的协议、推理模型、缓存机制及完整的 Agent 工程体系。

> 从第一条请求开始，每一次增加代码，都源于上一个版本解决不了的问题。直到有一天，你发现自己已经写出了一个 Agent。
