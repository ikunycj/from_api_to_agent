import { createChatClient } from './client.mjs'

const prompt = 'README.md 原文：最后一章，由自己写的 Agent 独立完成调研，把报告保存到 docs/research.md。' +
  '最终报告保存在哪里？只输出 JSON 对象，conclusion 写结论，source 写出处文件名，两个字段都用字符串。'

function parseConclusion(content) {
  let result
  try {
    result = JSON.parse(content)
  } catch {
    throw new Error('choices[0].message.content 不是合法 JSON。')
  }
  for (const field of ['conclusion', 'source']) {
    if (typeof result?.[field] !== 'string' || !result[field].trim()) {
      throw new Error('字段 ' + field + ' 必须是非空字符串。')
    }
  }
  return { conclusion: result.conclusion, source: result.source }
}

const conclusion = '最终报告保存到 docs/research.md。'
const samples = {
  valid: JSON.stringify({ conclusion, source: 'README.md' }),
  plain: conclusion,
  missing: JSON.stringify({ conclusion }),
}

async function main(args) {
  const [mode, sample = 'valid'] = args
  if (args.length && (mode !== '--demo' || args.length > 2 || !Object.hasOwn(samples, sample))) {
    throw new Error('用法：node examples/ch08-json/main.mjs [--demo [valid|plain|missing]]')
  }
  const client = createChatClient(mode === '--demo' ? () => Response.json({
    choices: [{ message: { role: 'assistant', content: samples[sample] }, finish_reason: 'stop' }],
  }) : undefined)
  const choice = await client.complete({ messages: [{ role: 'user', content: prompt }] })
  if (choice.finish_reason !== 'stop') throw new Error('本次只需要结论，模型返回了工具调用。')
  const result = parseConclusion(choice.message.content)
  client.print('字段校验通过，以下内容仍需对照原文核实。', result)
}

main(process.argv.slice(2)).catch(error => {
  console.error('解析实验停止。' + error.message)
  process.exitCode = 1
})
