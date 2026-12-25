import { createInterface } from 'node:readline'
import { createChatClient } from '../ch08-json/client.mjs'
import { runLoop } from './loop.mjs'

function simulate({ messages }) {
  if (messages.length === 1) {
    const call = {
      id: 'call_A', type: 'function',
      function: { name: 'read_file', arguments: JSON.stringify({ path: 'README.md' }) },
    }
    return Response.json({ choices: [{
      message: { role: 'assistant', content: null, tool_calls: [call] }, finish_reason: 'tool_calls',
    }] })
  }
  return Response.json({ choices: [{
    message: { role: 'assistant', content: '第一章要亲手完成调研，留下报告和操作记录。' }, finish_reason: 'stop',
  }] })
}

async function main(args) {
  if (args.length && (args.length !== 1 || args[0] !== '--demo')) {
    throw new Error('用法：node examples/ch12-agent-loop/main.mjs [--demo]')
  }
  const demo = args[0] === '--demo'
  const client = createChatClient(demo ? simulate : undefined)
  const reader = createInterface({ input: process.stdin, output: process.stdout })
  const lines = reader[Symbol.asyncIterator]()
  try {
    await runLoop(client.complete, async path => {
      const usage = demo ? '离线模拟模型，真实读取文件，不联网。' : '全文将随后续请求发送给 ' + client.endpoint + '。'
      console.log(usage + '允许读取本仓库的 ' + path + ' 吗？输入 y 确认，其他输入拒绝。')
      const { value } = await lines.next()
      return value?.trim().toLowerCase() === 'y'
    })
    console.log('循环正常停止，finish_reason 为 stop。请对照原文核实最后一条回答。')
  } finally {
    reader.close()
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error('循环未完成。' + error.message)
  process.exitCode = 1
})
