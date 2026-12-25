# 第 08 章 · 解析一条调研结论

第 02 章用 `curl` 查看回复。这里用 Node.js 22+ 内置的 `fetch` 发出一条非流式请求，再检查回复里的两个字段。在仓库根目录运行，无需安装依赖。

## 离线试三次

```bash
node examples/ch08-json/main.mjs --demo
node examples/ch08-json/main.mjs --demo plain
node examples/ch08-json/main.mjs --demo missing
```

三次都用固定的模拟响应，不读取密钥，也不联网。先看终端中客户端组织的 `model` 和 `messages`，再看模型返回的 `choices[0].message.content`。它是字符串，外层 JSON 解析成功后还需要再解析一次。

| 样例 | 内层内容 | 验收结果 |
| --- | --- | --- |
| `valid`（默认） | 含 `conclusion` 和 `source` 的对象 | 提取两个非空字符串，退出码 0 |
| `plain` | 普通文字 | 明确指出内容无法解析为 JSON，退出码 1 |
| `missing` | 只有 `conclusion` 的对象 | 指出缺少有效的 `source`，退出码 1 |

打开[本课介绍](../../README.md)核对最终报告路径。程序只验证字段，来源能否支持结论需要你判断。

## 发送真实请求

选择你信任的 Chat Completions 兼容服务。设置环境变量 `OPENAI_BASE_URL`（包含 `/v1` 的 HTTPS 基址，本机回环也支持 HTTP）、`OPENAI_MODEL` 和 `OPENAI_API_KEY`，再运行以下命令。请求会发送示例中写好的课程介绍摘录，可能产生费用。

```bash
node examples/ch08-json/main.mjs
```

[客户端](client.mjs)在基址后追加 `/chat/completions`，不打印认证头。HTTP 请求失败、外层 JSON 无效、缺少助手消息或 `finish_reason` 为 `length` 时，程序停止并报错。分享记录前请移除个人信息和凭据。

运行 `node --test examples/ch08-json/client.test.mjs` 可用固定响应和本机回环服务检查以上行为。到[第 12 章](../ch12-agent-loop/README.md)会复用同一个客户端处理工具请求。
