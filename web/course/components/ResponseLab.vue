<script setup lang="ts">
import { computed, ref } from 'vue'
import { Play, RotateCcw } from '@lucide/vue'
import JsonViewer from './JsonViewer.vue'
import { documentPaths, parseResponse } from './parseResponse'

const props = defineProps<{ chapter: number }>()

function sample(label: string, content: string | null, calls?: unknown[]) {
  const message = { role: 'assistant', content, tool_calls: calls }
  const choice = { index: 0, message, finish_reason: calls ? 'tool_calls' : 'stop' }
  return { label, raw: JSON.stringify({ choices: [choice] }, null, 2) }
}

const conclusion = '最终报告保存到 docs/research.md。'
const path = 'docs/design/course-design.md'
const question = { role: 'user', content: '根据 ' + path + '，手动回传工具结果和自动循环哪个先教？' }
const intent = { name: 'read_file', arguments: { path } }
const plain = '请提供课程目录，我需要核对章节顺序。'
const call = { id: 'call_123', type: 'function', function: { name: intent.name, arguments: JSON.stringify(intent.arguments) } }
const lab = computed(() => {
  if (props.chapter === 8) return {
    title: '从回复里取出结论和来源',
    hint: '解析响应体后，检查 choices[0].message.content 里的字符串能否再解析成 JSON。',
    request: { model: 'example-model', messages: [{ role: 'user', content:
      'README.md 摘录：最后一章，由自己写的 Agent 独立完成调研，把报告保存到 docs/research.md。' +
      '最终报告保存在哪里？只输出 JSON 对象，conclusion 写结论，source 写出处文件名，两个字段都用字符串。',
    }] },
    samples: [
      sample('完整结论', JSON.stringify({ conclusion, source: 'README.md' })),
      sample('普通文本', conclusion),
      sample('缺少来源', JSON.stringify({ conclusion })),
    ],
  }
  if (props.chapter === 9) return {
    title: '识别提示词约定的读取请求',
    hint: '这次把 JSON 格式写进 system 消息。先解析读取意图，再手动填入原文，观察下一轮的 messages。',
    request: { model: 'example-model', messages: [
      { role: 'system', content: '需要读取 README.md 或 docs/design/course-design.md 时，只输出一个 JSON 对象，如 ' + JSON.stringify(intent) + '。否则用普通文字回答。' },
      question,
    ] },
    samples: [
      sample('读取意图', JSON.stringify(intent)),
      sample('普通回复', plain),
      sample('缺少路径', JSON.stringify({ name: intent.name, arguments: {} })),
    ],
  }
  return {
    title: '从 tool_calls 找到调用参数',
    hint: '同一个问题，改用 tools 声明工具。对照 tool_choice 和模型返回的调用 ID，再解析 function.arguments。',
    request: { model: 'example-model', messages: [question], tools: [{
      type: 'function', function: {
        name: 'read_file', description: '读取一份课程文档',
        parameters: { type: 'object', properties: { path: { type: 'string', enum: documentPaths } }, required: ['path'] },
      },
    }], tool_choice: 'auto' },
    samples: [
      sample('原生调用', null, [call]),
      sample('普通回复', plain),
      sample('参数错误', null, [{ ...call, function: { ...call.function, arguments: '{' } }]),
    ],
  }
})

const raw = ref(lab.value.samples[0].raw)
const error = ref('')
const result = ref<ReturnType<typeof parseResponse>>()
const excerpt = ref('')
const nextRequest = computed(() => {
  const read = result.value?.manualRead
  if (!read || !excerpt.value.trim()) return
  return { ...lab.value.request, messages: [
    ...lab.value.request.messages,
    { role: 'assistant', content: read.content },
    { role: 'user', content: read.path + ' 原文\n' + excerpt.value },
  ] }
})

function clearResult() {
  result.value = undefined
  error.value = ''
  excerpt.value = ''
}
function loadSample(value: string) {
  raw.value = value
  clearResult()
}
function parse() {
  try {
    result.value = parseResponse(props.chapter, raw.value)
  } catch (cause) {
    if (!(cause instanceof Error)) throw cause
    error.value = cause.message
  }
}
</script>

<template>
  <section class="grid items-start gap-6 py-3 lg:grid-cols-2">
    <div class="grid min-w-0 gap-4 text-sm leading-7 [overflow-wrap:anywhere]">
      <h2 class="text-xl font-semibold">{{ lab.title }}</h2>
      <p>{{ lab.hint }}</p>
      <div class="flex flex-wrap gap-1" role="group" aria-label="模拟响应样例">
        <button v-for="item in lab.samples" :key="item.label" :aria-pressed="raw === item.raw"
          class="rounded px-3 py-1 hover:bg-[var(--course-soft)] aria-pressed:bg-[var(--course-wash)] aria-pressed:text-[var(--c-brand)]"
          @click="loadSample(item.raw)">{{ item.label }}</button>
      </div>
      <div class="grid min-w-0 gap-2">
        <label for="lab-response" class="font-semibold">响应体 · 可编辑</label>
        <textarea id="lab-response" v-model="raw" rows="12" autocomplete="off" spellcheck="false"
          class="w-full min-w-0 resize-y rounded-md border border-[var(--course-line)] bg-[var(--course-soft)] p-3 font-mono text-xs leading-5 focus:outline-[var(--c-brand)]"
          @input="clearResult" />
        <p class="text-xs leading-5 text-[var(--course-muted)]">可粘贴脱敏的非流式响应。只在本页解析，不上传、不保存。</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <el-button type="primary" @click="parse"><Play :size="16" />解析响应</el-button>
        <el-button text @click="loadSample(lab.samples[0].raw)"><RotateCcw :size="16" />重置</el-button>
      </div>
      <div aria-live="polite">
        <el-alert v-if="error" type="error" :title="error" :closable="false" />
        <template v-else-if="result">
          <p class="text-emerald-700">{{ result.title }}</p>
          <pre class="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-md bg-[var(--course-soft)] p-3 text-xs leading-6"><code>{{ JSON.stringify(result.data, null, 2) }}</code></pre>
        </template>
      </div>
      <div v-if="result?.manualRead" class="grid min-w-0 gap-2">
        <label for="lab-excerpt" class="font-semibold">手动摘录 {{ result.manualRead.path }} 的原文</label>
        <textarea id="lab-excerpt" v-model="excerpt" rows="3" autocomplete="off" placeholder="粘贴一段能核对章节先后的原文"
          class="w-full min-w-0 resize-y rounded-md border border-[var(--course-line)] p-3" />
      </div>
    </div>
    <div class="request grid min-w-0 gap-3">
      <p class="text-xs text-[var(--course-muted)]">模拟报文 · 不联网、不读取文件</p>
      <JsonViewer :value="nextRequest ?? lab.request" :label="nextRequest ? '下一轮请求预览' : 'POST /v1/chat/completions'"
        :note="nextRequest ? '原文由你填入最后一条 user 消息，尚未发送。' : '客户端请求体 · 对照模型返回的响应体'" />
    </div>
  </section>
</template>

<style scoped>
.request :deep(pre) { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
