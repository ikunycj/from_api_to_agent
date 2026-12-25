<script setup lang="ts">
import { ref } from 'vue'
import { ArrowRight, RotateCcw } from '@lucide/vue'
import { lessonGroups, lessons } from '../data/lessons'

const messages = [
  { role: 'user', text: '请读一下 README.md，告诉我第一章要做什么。' },
  { role: 'assistant', text: '请求调用 read_file，参数为 README.md，调用 ID 为 call_A。' },
  { role: 'tool', text: 'call_A 返回原文节选「第一章，你会亲手完成一次调研，留下报告和操作记录。」' },
  { role: 'assistant', text: '第一章需要你独立完成一次调研，保存报告和操作记录。' },
] as const
const count = ref(1)
const roleColors = {
  user: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  assistant: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  tool: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
}

const stages = [
  '独立找资料、核实来源，留下一份能和 Agent 对照的报告。',
  '从第一条 HTTP 请求开始，读懂模型返回的流式片段和 JSON。',
  '解析模型的工具请求，亲手把找到的原文发回去。',
  '把重复操作写成循环，管理消息、工具和运行状态。',
  '把模型、工具和会话拆成插件，在写入报告前确认内容。',
  '授权 Agent 自主查证并交付报告，和第一章的手稿逐条对照。',
] as const
</script>

<template>
  <div class="flex flex-col gap-20 pb-16">
    <section class="flex flex-col items-center px-2 pt-8 text-center sm:pt-20">
      <h1 class="text-3xl font-bold tracking-tight sm:text-5xl lg:text-6xl">From API to Agent</h1>
      <p class="mt-4 max-w-2xl text-base text-[var(--course-muted)] sm:text-xl">
        从第一条 HTTP 请求开始，亲手写出能独立完成调研的 Agent
      </p>
      <a href="#timeline" class="mt-8 inline-flex min-h-11 items-center gap-2 rounded-lg bg-zinc-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">
        开始学习 <ArrowRight :size="16" aria-hidden="true" />
      </a>
    </section>

    <section>
      <div class="mb-6 text-center">
        <h2 class="text-2xl font-bold sm:text-3xl">核心模式</h2>
        <p class="mt-2 text-[var(--course-muted)]">模型提出工具调用，程序获准后执行，再把结果发回模型。重复这个循环，直到模型给出答案。</p>
      </div>
      <div class="mx-auto max-w-2xl overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
        <div class="flex items-center gap-2 border-b border-zinc-800 px-4 py-2.5">
          <span class="size-3 rounded-full bg-red-500/70"></span>
          <span class="size-3 rounded-full bg-yellow-500/70"></span>
          <span class="size-3 rounded-full bg-green-500/70"></span>
          <span class="ml-3 text-xs text-zinc-400">loop.mjs · 简化示意</span>
        </div>
        <pre class="overflow-x-auto p-4 text-sm leading-relaxed text-zinc-300" tabindex="0" aria-label="Agent 循环简化代码"><code><span class="text-purple-400">while</span> (<span class="text-orange-300">true</span>) {
  <span class="text-purple-400">const</span> { message, finish_reason } = <span class="text-purple-400">await</span> <span class="text-blue-400">complete</span>({ messages, tools })
  messages.<span class="text-blue-400">push</span>(message)
  <span class="text-purple-400">if</span> (finish_reason !== <span class="text-green-400">'tool_calls'</span>) <span class="text-purple-400">break</span>
  <span class="text-purple-400">for</span> (<span class="text-purple-400">const</span> call <span class="text-purple-400">of</span> message.tool_calls) {
    <span class="text-purple-400">const</span> content = <span class="text-purple-400">await</span> <span class="text-blue-400">runWithApproval</span>(call)
    messages.<span class="text-blue-400">push</span>({ role: <span class="text-green-400">'tool'</span>, tool_call_id: call.id, content })
  }
}</code></pre>
      </div>
    </section>

    <section>
      <div class="mb-6 text-center">
        <h2 class="text-2xl font-bold sm:text-3xl">消息增长</h2>
        <p class="mt-2 text-[var(--course-muted)]">模拟读取 README.md，逐步看看每一轮多了哪条消息。</p>
      </div>
      <div class="mx-auto max-w-2xl rounded-xl border border-[var(--course-line)] p-4">
        <div class="flex items-center justify-between font-mono text-xs">
          <span class="text-[var(--course-muted)]">messages[]</span>
          <span class="rounded bg-[var(--course-soft)] px-1.5 py-0.5 tabular-nums">len={{ count }}</span>
        </div>
        <ol class="mt-3 flex flex-wrap gap-1.5">
          <li v-for="(message, index) in messages.slice(0, count)" :key="index" class="rounded px-2 py-1 font-mono text-xs leading-5" :class="roleColors[message.role]">
            {{ message.role }}
          </li>
        </ol>
        <p aria-live="polite" class="mt-3 min-h-12 text-sm leading-6">{{ messages[count - 1].text }}</p>
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--course-line)] pt-3 text-sm">
          <a href="#12" class="text-[var(--course-muted)] hover:underline">第 12 章 · Agent Loop</a>
          <button type="button" class="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--course-soft)] px-3 font-medium hover:underline" @click="count = count === messages.length ? 1 : count + 1">
            {{ count === messages.length ? '重新演示' : '下一步' }}
            <RotateCcw v-if="count === messages.length" :size="14" aria-hidden="true" />
            <ArrowRight v-else :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>

    <section>
      <div class="mb-6 text-center">
        <h2 class="text-2xl font-bold sm:text-3xl">学习路径</h2>
        <p class="mt-2 text-[var(--course-muted)]">{{ lessons.length }} 章，围绕同一个调研任务，从手工记录走到 Agent 独立交付。</p>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <a v-for="(group, index) in lessonGroups" :key="group.start" :href="'#' + lessons[group.start - 1].num"
          class="group rounded-xl border bg-[var(--course-bg)] p-6 shadow-sm transition-colors dark:bg-zinc-900"
          :class="group.section === '基础篇' ? 'border-blue-500/30 hover:border-blue-500/60' : 'border-emerald-500/30 hover:border-emerald-500/60'">
          <div class="flex items-center justify-between text-xs">
            <span class="rounded-full px-2.5 py-0.5 font-medium" :class="group.section === '基础篇' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'">{{ group.section }}</span>
            <span class="tabular-nums text-[var(--course-muted)]">第 {{ lessons[group.start - 1].num }}<template v-if="group.start !== group.end">–{{ lessons[group.end - 1].num }}</template> 章</span>
          </div>
          <h3 class="mt-3 text-sm font-semibold group-hover:underline">{{ group.title }}</h3>
          <p class="mt-1 text-sm leading-6 text-[var(--course-muted)]">{{ stages[index] }}</p>
        </a>
      </div>
      <div class="mt-6 text-center">
        <a href="#timeline" class="inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:underline">
          查看全部章节 <ArrowRight :size="16" aria-hidden="true" />
        </a>
      </div>
    </section>
  </div>
</template>
