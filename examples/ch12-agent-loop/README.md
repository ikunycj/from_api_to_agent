# 第 12 章 · 让程序接管文件读取

第 11 章由你手动配对工具结果。现在复用[第 08 章的 HTTP 客户端](../ch08-json/client.mjs)，让[循环](loop.mjs)按调用 ID 追加结果。使用 Node.js 22+ 在仓库根目录运行。

## 先走两次离线流程

```bash
node examples/ch12-agent-loop/main.mjs --demo
```

模型回复固定，不联网。第一轮模拟请求展示 `messages`、`tools` 和 `tool_choice`。模拟助手在 `tool_calls` 中请求读取 `README.md`，到这一步程序还没有读取正文。

1. 第一次输入 `n` 或直接回车。检查程序以退出码 1 停止，没有读取文档，也没有第二轮请求。
2. 再运行一次，输入 `y`。程序真实读取本仓库的 README。核对第二轮请求中的 `assistant.tool_calls[0].id` 和 `tool.tool_call_id`，二者都是 `call_A`。终端用字符数代替文件正文，最后的模拟回答以 `finish_reason` 为 `stop` 结束。

## 连接真实模型

先按[本机配置说明](../ch08-json/README.md#发送真实请求)设置环境变量，选用支持 `tools` 的模型。启动后程序立即发送问题和工具声明，可能产生费用。

```bash
node examples/ch12-agent-loop/main.mjs
```

先核对终端显示的目标地址和请求的文档，确认文件中没有敏感内容再输入 `y`。程序只允许 `README.md` 和 `docs/design/course-design.md`，拒绝指向其他路径的符号链接。每次调用都需确认，同轮全部获批才读取。**真实模式会把获批文件的全文放入后续请求，发送给指定服务商**。分享日志前也要检查模型是否引用了私人内容。

模型可能直接回答。此时即使正常停止，也要检查记录中是否真的出现了工具结果。循环最多请求 4 轮，最后一轮仍要求工具时停止，避免无机会回传却继续读文件。请求失败、截断、越界、拒绝或步数耗尽时输出原因，退出码 1。

运行 `node --test examples/ch12-agent-loop/loop.test.mjs` 可用固定响应覆盖多调用配对、拒绝、路径和软链越界、请求失败、截断和预算耗尽，测试不访问外部 API。
