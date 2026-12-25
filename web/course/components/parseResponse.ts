function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function decode(text: string, field: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(field + ' 不是有效的 JSON，请检查引号、转义和括号。')
  }
}

function readIntent(name: unknown, args: unknown) {
  if (name !== 'read_file') throw new Error('本次只声明了 read_file，请核对工具名。')
  if (!isObject(args) || !hasText(args.path)) {
    throw new Error('read_file 缺少有效的 arguments.path，请填写非空文件路径。')
  }
  if (!documentPaths.includes(args.path)) throw new Error('本次只能请求 README.md 或 docs/design/course-design.md。')
  return { name, arguments: { path: args.path } }
}

export const documentPaths = ['README.md', 'docs/design/course-design.md']

export function parseResponse(chapter: number, raw: string) {
  const body = decode(raw, '外层响应体')
  const choice = isObject(body) && Array.isArray(body.choices) && body.choices[0]
  if (!isObject(choice) || !isObject(choice.message) || choice.message.role !== 'assistant') {
    throw new Error('请提供完整的非流式响应，choices[0].message 应为 assistant 消息。')
  }
  if (choice.finish_reason === 'length') {
    throw new Error('finish_reason 为 length，输出可能已截断。请先取得完整响应。')
  }

  const { content, tool_calls } = choice.message
  if (tool_calls != null && !Array.isArray(tool_calls)) throw new Error('tool_calls 应为数组。')
  if (chapter === 10 && choice.finish_reason === 'tool_calls') {
    if (!tool_calls?.length) throw new Error('找不到有效的 tool_calls，请检查调用列表。')
    const ids = new Set<string>()
    const calls = tool_calls.map((call: unknown, index: number) => {
      const field = 'tool_calls[' + index + ']'
      if (!isObject(call) || !hasText(call.id) || call.type !== 'function' || !isObject(call.function)) {
        throw new Error(field + ' 需要调用 id、类型 function 和对应的 function 对象。')
      }
      if (ids.has(call.id)) throw new Error(field + '.id 重复，无法区分两次调用的结果。')
      ids.add(call.id)
      const args = call.function.arguments
      if (!hasText(args)) throw new Error(field + '.function.arguments 应为 JSON 字符串。')
      return { id: call.id, ...readIntent(call.function.name, decode(args, field + '.function.arguments')) }
    })
    return { title: '已解析 tool_calls，文件尚未读取。下一章将用 id 配对结果。', data: calls }
  }
  if (choice.finish_reason !== 'stop' || tool_calls?.length) {
    throw new Error('请检查 finish_reason。普通回复应为 stop，第 10 章的原生工具调用应为 tool_calls。')
  }

  if (!hasText(content)) throw new Error('响应体已解析，message.content 应为非空字符串。')
  if (chapter === 10) {
    return { title: '这是普通回复。tool_choice 为 auto 时可以不调用工具。', data: { content } }
  }
  if (chapter === 9 && !content.trimStart().startsWith('{')) {
    return { title: '普通回复。按本章约定，只有独立的 JSON 对象才会被识别为工具调用。', data: { content } }
  }
  const inner = decode(content, '响应体已解析，但 message.content')
  if (!isObject(inner)) throw new Error('message.content 中的 JSON 应为对象。')
  if (chapter === 9) {
    const data = readIntent(inner.name, inner.arguments)
    return {
      title: '从 message.content 提取到读取意图。文件仍需你手动打开。', data,
      manualRead: { path: data.arguments.path, content },
    }
  }
  const { conclusion, source } = inner
  if (!hasText(conclusion)) throw new Error('内层 JSON 缺少有效的 conclusion，请填写非空结论。')
  if (!hasText(source)) throw new Error('内层 JSON 缺少有效的 source。这条结论还没有可核对的出处。')
  return { title: '两层 JSON 均已解析。请回到 source 核对原文能否支持结论。', data: { conclusion, source } }
}
