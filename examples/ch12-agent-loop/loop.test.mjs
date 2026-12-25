import assert from 'node:assert/strict'
import { copyFile, mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createChatClient } from '../ch08-json/client.mjs'
import { runLoop } from './loop.mjs'

const readme = 'README.md'
const design = 'docs/design/course-design.md'
const call = (id, path = readme) => ({
  id, type: 'function', function: { name: 'read_file', arguments: JSON.stringify({ path }) },
})
const request = (...calls) => ({
  message: { role: 'assistant', content: null, tool_calls: calls }, finish_reason: 'tool_calls',
})

test('两次获批读取真实文档，第二轮保留调用和匹配的结果，回答后停止', async () => {
  const first = request(call('B', design), call('A'))
  const requests = []
  const approvals = []
  await runLoop(async body => {
    requests.push(structuredClone(body))
    return requests.length === 1 ? first : { finish_reason: 'stop' }
  }, path => { approvals.push(path); return true })
  assert.deepEqual(approvals, [design, readme])
  assert.equal(requests.length, 2)
  assert.deepEqual(requests[1].tools, requests[0].tools)
  assert.deepEqual(requests[1].messages, [
    ...requests[0].messages, first.message,
    { role: 'tool', tool_call_id: 'B', content: await readFile(new URL('../../' + design, import.meta.url), 'utf8') },
    { role: 'tool', tool_call_id: 'A', content: await readFile(new URL('../../' + readme, import.meta.url), 'utf8') },
  ])
})

test('同批有一次拒绝就不读文件，不回传', async () => {
  let count = 0
  await assert.rejects(runLoop(() => {
    count++
    return request(call('A'), call('B', design))
  }, path => path === readme, assert.fail), /拒绝读取/)
  assert.equal(count, 1)
})

test('无效调用不进入审批或读取', async () => {
  for (const [invalid, reason] of [
    [call('B', '../README.md'), /路径/], [call('B', 'AGENTS.md'), /路径/],
    [call('A'), /重复/], [call(''), /id/],
    [{ ...call('B'), function: { name: 'write_file' } }, /只允许调用/],
    [{ ...call('B'), function: { name: 'read_file', arguments: '{' } }, /function.arguments/],
  ]) {
    await assert.rejects(runLoop(() => request(call('A'), invalid), assert.fail, assert.fail), reason)
  }
})

test('拒绝允许路径指向仓库外的符号链接', async t => {
  const tmp = await mkdtemp(join(tmpdir(), 'course-loop-'))
  t.after(() => rm(tmp, { recursive: true, force: true }))
  const root = join(tmp, 'project')
  const dir = join(root, 'examples/ch12-agent-loop')
  await mkdir(dir, { recursive: true })
  await writeFile(join(tmp, 'outside.md'), 'outside')
  await symlink(join(tmp, 'outside.md'), join(root, readme))
  const file = join(dir, 'loop.mjs')
  await copyFile(new URL('./loop.mjs', import.meta.url), file)
  const fixture = await import(file)
  await assert.rejects(fixture.runLoop(() => request(call('A')), () => true), /符号链接/)
})

test('请求失败和截断都终止，未进入读取', async () => {
  for (const [response, reason] of [
    [new Response('', { status: 503 }), /请求失败/],
    [Response.json({ choices: [{ ...request(call('A')), finish_reason: 'length' }] }), /截断/],
  ]) {
    const { complete } = createChatClient(() => response)
    await assert.rejects(runLoop(complete, assert.fail, assert.fail), reason)
  }
})

test('耗尽预算不再读取和请求', async () => {
  let requests = 0
  let reads = 0
  await assert.rejects(runLoop(() => request(call(String(++requests))), () => true, () => {
    reads++
    return '本地结果'
  }), /步数已耗尽/)
  assert.equal(requests, 4)
  assert.equal(reads, 3)
})
