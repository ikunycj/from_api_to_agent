import { readFile, realpath } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../..')
const documents = ['README.md', 'docs/design/course-design.md']
const tools = [{
  type: 'function',
  function: {
    name: 'read_file',
    description: '读取一份课程文档的全文',
    parameters: {
      type: 'object',
      properties: { path: { type: 'string', enum: documents } },
      required: ['path'], additionalProperties: false,
    },
  },
}]

function parseRead(call, seen) {
  if (typeof call?.id !== 'string' || !call.id.trim() || seen.has(call.id)) {
    throw new Error('工具调用 id 为空或重复。')
  }
  seen.add(call.id)
  if (call.type !== 'function' || call.function?.name !== 'read_file') {
    throw new Error('只允许调用 read_file。')
  }
  const raw = call.function.arguments
  if (typeof raw !== 'string') throw new Error('function.arguments 必须是 JSON 字符串。')
  let args
  try {
    args = JSON.parse(raw)
  } catch {
    throw new Error('function.arguments 不是合法 JSON。')
  }
  if (!documents.includes(args?.path) || Object.keys(args).length !== 1) {
    throw new Error('read_file 只能接收允许的课程文档路径 path。')
  }
  return { id: call.id, path: args.path }
}

async function readDocument(path) {
  const filename = resolve(root, path)
  if (await realpath(filename) !== filename) throw new Error('不读取经符号链接指向的文档。')
  return readFile(filename, 'utf8')
}

export async function runLoop(complete, approve, read = readDocument) {
  const messages = [{ role: 'user', content: '请先调用 read_file 读取 README.md，根据原文回答第一章要做什么。' }]
  const seen = new Set()
  const maxRequests = 4
  for (let round = 1; round <= maxRequests; round++) {
    const choice = await complete({ messages, tools })
    if (choice.finish_reason === 'stop') return
    if (round === maxRequests) throw new Error('请求步数已耗尽，最后一轮的工具未执行。')

    // 先检查整批调用，全部获批后才读取。拒绝时不发送部分结果。
    const reads = choice.message.tool_calls.map(call => parseRead(call, seen))
    for (const { path } of reads) {
      if (!await approve(path)) throw new Error('拒绝读取，本轮未读文件，循环停止。')
    }
    messages.push(choice.message)
    for (const { id, path } of reads) {
      const content = await read(path)
      messages.push({ role: 'tool', tool_call_id: id, content })
    }
  }
}
