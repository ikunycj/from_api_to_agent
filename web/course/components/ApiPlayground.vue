<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { Send } from '@lucide/vue'
import JsonViewer from './JsonViewer.vue'

const samples = [
  {
    question: '请推荐三个搜索词，帮助我查找从大模型 API 开始教人构建 Agent 的开源课程。',
    answer: 'agent from scratch、LLM API 教程、构建智能体 开源课程',
  },
  {
    question: '请把范围缩小到用原始 HTTP 请求讲解工具调用的开源课程，推荐三个搜索词。',
    answer: 'curl tool calling tutorial、HTTP 工具调用 示例、chat completions agent loop',
  },
]
const mode = ref('模拟示例')
const local = computed(() => mode.value === '本机模型')
const sample = ref(0)
const base = ref('http://127.0.0.1:11434/v1')
const model = ref('')
const question = ref(samples[0].question)
const panel = ref('请求')
const loading = ref(false)
const error = ref('')
const response = ref<{ status: number; raw: string; answer?: string }>()
let controller: AbortController | undefined

const request = computed(() => ({
  model: local.value ? model.value.trim() : 'example-model',
  messages: [{ role: 'user', content: local.value ? question.value : samples[sample.value].question }],
}))
const simulated = computed(() => ({ choices: [{
  index: 0, message: { role: 'assistant', content: samples[sample.value].answer }, finish_reason: 'stop',
}] }))
const answer = computed(() => local.value ? response.value?.answer : samples[sample.value].answer)

watch([mode, base, model, question, sample], () => {
  error.value = ''
  response.value = undefined
  panel.value = '请求'
})
onUnmounted(() => controller?.abort())

async function send() {
  error.value = ''
  response.value = undefined
  panel.value = '请求'
  const url = URL.canParse(base.value) ? new URL(base.value) : null
  if (!url || !['http:', 'https:'].includes(url.protocol) || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
      || url.username || url.password || url.search || url.hash || !['/v1', '/v1/'].includes(url.pathname)) {
    error.value = '请填写以 /v1 结尾的本机回环地址，只接受 localhost、127.0.0.1 或 [::1]，请勿附加凭据或参数。'
    return
  }
  if (!request.value.model || !question.value.trim()) {
    error.value = '请填写本机已加载的模型名和问题。'
    return
  }
  loading.value = true
  controller = new AbortController()
  const timeout = window.setTimeout(() => controller?.abort(), 60000)
  try {
    const result = await fetch(url.origin + '/v1/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store',
      signal: controller.signal, body: JSON.stringify(request.value),
    })
    const raw = await result.text()
    response.value = { status: result.status, raw }
    panel.value = '响应'
    if (!result.ok) {
      error.value = 'HTTP ' + result.status + '，请查看响应原文并核对服务和模型名。'
      return
    }
    const body = JSON.parse(raw)
    const choice = Array.isArray(body?.choices) && body.choices[0]
    if (choice?.message?.role !== 'assistant' || typeof choice.message.content !== 'string' || !choice.message.content.trim()) {
      error.value = '未找到有效的 choices[0].message 助手正文。请核对非流式响应格式。'
      return
    }
    response.value.answer = choice.message.content
    if (choice.finish_reason === 'length') error.value = 'finish_reason 为 length，回答已截断。'
    else if (choice.finish_reason !== 'stop') error.value = '未收到正常结束标记 stop，请核对响应中的 finish_reason。'
  } catch (cause) {
    if (cause instanceof SyntaxError) error.value = '收到的响应体不是有效的 JSON，请检查响应原文。'
    else if (controller.signal.aborted) error.value = '等待本机响应超过 60 秒，请检查模型服务。'
    else error.value = '无法读取本机响应。请检查服务地址、浏览器本地网络权限和跨域设置。'
  } finally {
    window.clearTimeout(timeout)
    loading.value = false
  }
}
</script>

<template>
  <section class="grid items-start gap-6 py-3 lg:grid-cols-2">
    <div class="grid min-w-0 gap-4 text-sm leading-7">
      <h2 class="text-xl font-semibold">请模型推荐三个搜索词</h2>
      <el-segmented v-model="mode" :options="['模拟示例', '本机模型']" :disabled="loading" aria-label="请求方式" />
      <template v-if="!local">
        <p>先看客户端发出的 model 和 messages，再到响应中找到 choices[0].message。换个问题，搜索词会怎样变化？</p>
        <el-segmented v-model="sample" :options="[{ label: '找课程', value: 0 }, { label: '找工具调用示例', value: 1 }]" aria-label="示例问题" />
        <p class="border-l-2 border-[var(--course-line)] pl-4">{{ samples[sample].question }}</p>
      </template>
      <template v-else>
        <label>服务基址 <el-input v-model="base" :disabled="loading" aria-label="服务基址" autocomplete="off" /></label>
        <label>模型名 <el-input v-model="model" :disabled="loading" placeholder="填写已加载的模型名" aria-label="模型名" autocomplete="off" /></label>
        <label>问题 <el-input v-model="question" type="textarea" :rows="3" :disabled="loading" aria-label="问题" /></label>
        <p class="text-[var(--course-muted)]">只连接你信任的免密本机服务。请允许当前网页来源跨域访问，勿填密钥或私密资料。需要密钥时请用课后验收里的终端示例。</p>
        <el-button class="justify-self-start" type="primary" :loading="loading" @click="send">
          <Send v-if="!loading" :size="16" />{{ loading ? '等待响应' : '发送到本机' }}
        </el-button>
      </template>
      <div aria-live="polite" class="grid min-w-0 gap-2">
        <el-alert v-if="error" type="warning" :closable="false" :title="error" />
        <template v-if="answer">
          <h3 class="border-t border-[var(--course-line)] pt-4 font-semibold">{{ local ? '本机回复' : '模拟回复' }}</h3>
          <p class="whitespace-pre-wrap [overflow-wrap:anywhere]">{{ answer }}</p>
          <p class="text-[var(--course-muted)]">挑一个词亲自搜索，打开项目原文。把推荐词、搜索结果和读过的页面分开记录。</p>
        </template>
      </div>
    </div>
    <div class="grid min-w-0 gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <el-segmented v-model="panel" :options="['请求', '响应']" aria-label="查看报文" />
        <span class="text-xs text-[var(--course-muted)]">{{ !local ? '模拟报文 · 无网络请求' : response ? '本机 · HTTP ' + response.status : loading ? '正在请求本机' : '本机请求预览' }}</span>
      </div>
      <JsonViewer v-if="panel === '请求'" :value="request" label="POST /v1/chat/completions" note="客户端发送的 JSON 请求体" />
      <JsonViewer v-else-if="!local" :value="simulated" label="模拟响应 · HTTP 200" note="模型返回了搜索词，尚未执行搜索。" />
      <div v-else-if="response" class="overflow-hidden rounded-lg bg-[oklch(.235_.014_255)] text-white">
        <h3 class="border-b border-white/10 bg-white/5 px-4 py-3 font-mono text-xs">HTTP {{ response.status }} · 响应原文</h3>
        <pre class="max-h-[430px] overflow-auto whitespace-pre-wrap p-4 font-mono text-xs leading-6 [overflow-wrap:anywhere]"><code>{{ response.raw || '（空响应体）' }}</code></pre>
      </div>
      <p v-else class="text-sm text-[var(--course-muted)]">{{ loading ? '正在等待本机响应。' : '发送请求后，可在这里查看 HTTP 状态和响应原文。' }}</p>
    </div>
  </section>
</template>
