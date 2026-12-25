# 第 02 章 · 第一条 HTTP 请求

先看客户端要发送的内容。下面是请求体示意，`example-model` 代表你选用的模型。

```json
{
  "model": "example-model",
  "messages": [{"role": "user", "content": "请推荐三个搜索词，帮助我查找从大模型 API 开始教人构建 Agent 的开源课程。"}]
}
```

以下是模拟响应节选。

```json
{
  "choices": [{
    "message": {"role": "assistant", "content": "agent from scratch、LLM API 教程、构建智能体 开源课程"},
    "finish_reason": "stop"
  }]
}
```

## 用 curl 发送真实请求

在终端设置 `OPENAI_BASE_URL`（可信的 Chat Completions 兼容服务基址，含 `/v1`）、`OPENAI_MODEL` 和 `OPENAI_API_KEY`。可对照 [OpenAI 接口文档](https://platform.openai.com/docs/api-reference/chat/create)。外部服务使用 HTTPS，本机回环服务可用 HTTP。不要把密钥写入脚本、网页或提交记录。

下面的命令在仓库根目录执行，需要 Bash 和 [curl 8.3+](https://curl.se/docs/manpage.html#--variable)。每次运行都会发送一次请求，可能产生费用。

```bash
bash examples/ch02-http-request/request.sh
bash examples/ch02-http-request/request.sh '请把范围缩小到用原始 HTTP 请求讲解工具调用的开源课程，推荐三个搜索词。'
```

打开[请求脚本](request.sh)对照。curl 自动用 POST 将请求体发到基址下的 `/chat/completions`，由环境变量拼出认证头和模型名，`:json` 转义问题中的引号与换行。先读 HTTP 状态，再在响应体中找 `choices[0].message`。HTTP 4xx 或 5xx 时保留错误正文并返回失败。若课程网页的本机模式遇到跨域限制，也可以在终端使用这个脚本连接已配置密钥的服务。

任选一个词实际搜索，打开项目原文，分别记录模型建议、候选页面和亲自核对的内容。分享记录前移除响应头和正文里的敏感信息。第 03 章会继续改变 `messages`，到[第 08 章](../ch08-json/README.md)再用程序解析回复。
