// 真实请求和离线演示共用响应解析，只有真实请求会读取环境变量。
function liveConfig() {
  const base = process.env.OPENAI_BASE_URL?.trim()
  const model = process.env.OPENAI_MODEL?.trim()
  const key = process.env.OPENAI_API_KEY?.trim()
  if (!base || !model || !key) {
    throw new Error('请设置 OPENAI_BASE_URL、OPENAI_MODEL 和 OPENAI_API_KEY，或使用 --demo 离线运行。')
  }
  const url = URL.canParse(base) ? new URL(base) : null
  const local = url?.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (!url || (!local && url.protocol !== 'https:') || url.username || url.password || url.search || url.hash) {
    throw new Error('OPENAI_BASE_URL 应为不含凭据、查询参数和片段的 HTTPS 地址。本机回环地址可用 HTTP。')
  }
  url.pathname = url.pathname.replace(/\/+$/, '') + '/chat/completions'
  return { endpoint: url.href, model, key }
}

export function createChatClient(simulate) {
  const { endpoint, model, key } = simulate
    ? { endpoint: '离线模拟', model: 'example-model' }
    : liveConfig()

  function print(label, value) {
    const json = JSON.stringify(value, null, 2)
    console.log(label, key ? json.replaceAll(key, '<已隐藏>') : json)
  }

  async function complete({ messages, tools }) {
    const body = { model, messages }
    if (tools) Object.assign(body, { tools, tool_choice: 'auto' })

    // 终端保留调用 ID，省略已授权文件的正文。发送时使用原始 body。
    const preview = messages.map(message => message.role === 'tool'
      ? { ...message, content: '（正文已省略，共 ' + message.content.length + ' 个字符）' }
      : message)
    print(simulate ? '模拟请求' : 'POST ' + endpoint, { ...body, messages: preview })

    const response = simulate ? simulate(body) : await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify(body),
    })
    if (!response.ok) throw new Error('请求失败，HTTP ' + response.status)

    let data
    try {
      data = await response.json()
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error('HTTP 响应体不是合法 JSON。')
      throw error
    }
    print(simulate ? '模拟响应' : 'HTTP ' + response.status, data)

    const choice = Array.isArray(data?.choices) && data.choices[0]
    if (!choice) throw new Error('响应缺少 choices[0]。')
    if (choice.finish_reason === 'length') throw new Error('回答已截断，finish_reason 为 length。')
    const { message, finish_reason } = choice
    if (message?.role !== 'assistant') throw new Error('choices[0].message 缺少有效的 assistant 消息。')
    if (finish_reason === 'stop') {
      if (typeof message.content !== 'string' || !message.content.trim() || message.tool_calls?.length) {
        throw new Error('finish_reason 为 stop 时应有回答正文且没有待执行的工具。')
      }
    } else if (finish_reason === 'tool_calls') {
      if (!Array.isArray(message.tool_calls) || !message.tool_calls.length) {
        throw new Error('响应缺少有效的 message.tool_calls。')
      }
    } else {
      throw new Error('finish_reason 缺失或不支持，无法继续。')
    }
    return choice
  }

  return { endpoint, complete, print }
}
