import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { promisify } from 'node:util'
import { createChatClient } from './client.mjs'

const run = promisify(execFile)
const cwd = import.meta.dirname

test('离线判定内层 JSON 正常、普通文本和缺少来源', async () => {
  const { stdout } = await run(process.execPath, ['main.mjs', '--demo'], { cwd, env: {} })
  assert.match(stdout, /字段校验通过/)
  assert.match(stdout, /"source": "README.md"/)
  for (const [name, error] of [['plain', /message.content 不是合法 JSON/], ['missing', /字段 source/]]) {
    await assert.rejects(run(process.execPath, ['main.mjs', '--demo', name], { cwd, env: {} }), { code: 1, stderr: error })
  }
})

test('本机回环接口收到完整 POST，日志不显示请求头和响应中的密钥', async t => {
  const key = 'local-test-only'
  const server = createServer(async (req, res) => {
    assert.equal(req.method, 'POST')
    assert.equal(req.url, '/v1/chat/completions')
    assert.equal(req.headers.authorization, 'Bearer ' + key)
    let raw = ''
    for await (const chunk of req) raw += chunk
    const body = JSON.parse(raw)
    assert.equal(body.model, 'test-model')
    assert.equal(body.messages[0].role, 'user')
    const content = JSON.stringify({ conclusion: '测试结论', source: 'README.md' })
    res.end(JSON.stringify({ echo: key, choices: [{ message: { role: 'assistant', content }, finish_reason: 'stop' }] }))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const env = {
    OPENAI_BASE_URL: 'http://127.0.0.1:' + server.address().port + '/v1/',
    OPENAI_MODEL: 'test-model', OPENAI_API_KEY: key,
  }
  const { stdout, stderr } = await run(process.execPath, ['main.mjs'], { cwd, env })
  assert.match(stdout, /测试结论/)
  assert.equal((stdout + stderr).includes(key), false)
})

test('区分 HTTP 失败、无效响应、缺失 choices 与截断', async () => {
  for (const [response, error] of [
    [new Response('失败', { status: 429 }), /HTTP 429/],
    [new Response('无效响应'), /响应体不是合法 JSON/],
    [Response.json({ choices: [] }), /缺少 choices/],
    [Response.json({ choices: [{ finish_reason: 'length' }] }), /截断/],
    [Response.json({ choices: [{ finish_reason: 'stop', message: { role: 'user' } }] }), /assistant 消息/],
  ]) {
    await assert.rejects(createChatClient(() => response).complete({ messages: [] }), error)
  }
})
