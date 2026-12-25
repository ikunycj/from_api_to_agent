<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { ArrowRight, ArrowUpRight, RotateCcw } from '@lucide/vue'
import HomeLoopCode from './HomeLoopCode.vue'
import HomeDirectory from './HomeDirectory.vue'

const messages = [
  {
    role: 'user', text: '第一章要做什么？', lines: [1],
    title: '把问题放进消息列表', note: '第一次请求只带着你的问题。',
  },
  {
    role: 'assistant', text: 'read_file("README.md")', lines: [4],
    title: '模型请求调用工具', note: '先保留这次调用，等程序确认读取权限。',
  },
  {
    role: 'tool', text: '亲手调研，留下报告和操作记录。', lines: [7, 8],
    title: '程序追加工具结果', note: '按调用 ID 配对结果，再发起第二次请求。',
  },
  {
    role: 'assistant', text: '第一章要独立调研，保存报告和操作记录。', lines: [4, 5],
    title: '模型回答，循环结束', note: '这次回复没有新的工具调用，程序退出循环。',
  },
] as const
const count = ref(1)
const current = computed(() => messages[count.value - 1])
</script>

<template>
  <div class="home mx-auto">
    <section class="pt-14 text-center sm:pt-16 lg:pt-20">
      <h1 class="hero-title">From API to <span class="text-[var(--course-sky)]">Agent</span></h1>
      <p class="mt-3 text-balance text-base leading-7 text-[var(--course-muted)] sm:text-[19px]">
        从第一条 HTTP 请求开始，一步步写出自己的 Agent。
      </p>
      <a href="#01" class="mt-6 inline-flex min-h-11 items-center gap-3 rounded-lg bg-[var(--course-ink)] px-5 text-[15px] font-semibold text-[var(--course-bg)] hover:bg-[var(--c-brand)]">
        开始学习 <ArrowRight :size="18" aria-hidden="true" />
      </a>
      <h2 class="mt-12 text-[26px] font-bold">核心循环</h2>
      <p class="mt-2 leading-7 text-[var(--course-muted)]">模型发出工具调用请求，<span class="inline-block">程序获准后执行并把结果发回模型。</span></p>
      <div class="relative mx-auto mt-12 max-w-[41rem] text-left md:mt-5">
        <img :src="withBase('/xiaoba/loop.svg')" alt="" width="78" height="78" class="perched" />
        <HomeLoopCode class="overflow-hidden rounded-xl" />
      </div>
    </section>

    <section class="home-section" aria-labelledby="loop-title">
      <h2 id="loop-title" class="section-title">拆开一次 <span class="text-[var(--course-sky)]">Agent Loop</span></h2>
      <p class="section-intro">点「下一步」，看代码如何逐条添加消息。</p>
      <div class="mt-8 grid overflow-hidden rounded-xl border border-[var(--course-line)] lg:grid-cols-[54%_46%]">
        <HomeLoopCode :active-lines="current.lines" class="border-[var(--course-line)] lg:border-r" />
        <div class="flex min-w-0 flex-col px-4 pb-4 sm:px-6">
          <div class="flex h-11 items-center justify-between font-mono text-sm">
            <b>messages[]</b>
            <span class="text-[var(--course-muted)]">len = {{ count }}</span>
          </div>
          <ol class="flex-1 space-y-3 py-3" aria-label="模拟对话记录">
            <li v-for="(message, index) in messages.slice(0, count)" :key="index"
              class="grid grid-cols-[5rem_1fr] gap-2 text-sm leading-6 sm:gap-3">
              <span class="font-mono text-[13px]" :class="message.role === 'assistant' ? 'text-purple-800 dark:text-purple-300' : message.role === 'tool' ? 'text-emerald-800 dark:text-emerald-300' : 'text-[var(--c-brand)]'">
                {{ message.role }}
              </span>
              <span class="[overflow-wrap:anywhere]">{{ message.text }}</span>
            </li>
          </ol>
          <div class="mt-2 flex items-center gap-3 border-t border-[var(--course-line)] pt-4" aria-live="polite" aria-atomic="true">
            <img :src="withBase('/xiaoba/loop.svg')" width="64" height="64" alt="" class="w-12 shrink-0 sm:w-16" />
            <div>
              <h3 class="font-semibold">{{ current.title }}</h3>
              <p class="mt-1 text-sm leading-6 text-[var(--course-muted)]">{{ current.note }}</p>
            </div>
          </div>
        </div>
        <div class="row-start-2 flex flex-wrap items-center gap-3 border-y border-[var(--course-line)] px-3 py-3 sm:px-6 lg:col-span-2 lg:border-b-0">
          <span class="text-xs tabular-nums text-[var(--c-brand)] sm:text-sm">模拟演示　{{ count }} / {{ messages.length }}</span>
          <span class="hidden gap-1 sm:flex" aria-hidden="true">
            <i v-for="i in messages.length" :key="i" class="h-1 w-5 rounded-full" :class="i <= count ? 'bg-[var(--course-sky)]' : 'bg-[var(--course-line)]'" />
          </span>
          <button type="button" class="ml-auto inline-flex min-h-11 items-center gap-1 text-sm text-[var(--course-muted)] enabled:hover:underline disabled:opacity-50"
            :disabled="count === 1" @click="count = 1">
            <RotateCcw :size="15" class="hidden sm:block" aria-hidden="true" />重置
          </button>
          <button type="button" class="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--c-brand)] px-3 text-sm font-medium text-[var(--course-on-brand)] hover:bg-[var(--c-brand-dark)] sm:px-5"
            @click="count = count === messages.length ? 1 : count + 1">
            {{ count === messages.length ? '重新演示' : '下一步' }} <ArrowRight :size="17" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div class="mt-5 flex flex-wrap items-center justify-center gap-x-4 text-sm text-[var(--course-muted)]">
        想试试拒绝读取会发生什么？
        <a href="#12" class="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--c-brand)] hover:underline">
          进入第 12 章实验 <ArrowRight :size="16" aria-hidden="true" />
        </a>
      </div>
    </section>

    <HomeDirectory />

    <footer class="flex flex-wrap items-center justify-between gap-x-6 border-t border-[var(--course-line)] py-7 text-sm text-[var(--course-muted)]">
      <span>© {{ new Date().getFullYear() }} 小八博客</span>
      <nav aria-label="相关链接" class="flex gap-5">
        <a href="https://github.com/ikunycj/From-API-to-Agent" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center gap-1 hover:underline">
          GitHub <ArrowUpRight :size="15" aria-hidden="true" />
        </a>
        <a href="https://xiaoba.blog/" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center gap-1 hover:underline">
          小八博客 <ArrowUpRight :size="15" aria-hidden="true" />
        </a>
      </nav>
    </footer>
  </div>
</template>

<style scoped>
.home {
  width: min(62rem, 100% - clamp(2rem, 9vw, 7rem));
  --course-line: color-mix(in srgb, var(--course-muted) 20%, var(--course-bg));
}
.hero-title {
  font: 750 clamp(1.75rem, 9vw, 3.75rem)/1.16 var(--vp-font-family-base);
  letter-spacing: -.04em;
}
.perched {
  position: absolute;
  right: .8rem;
  bottom: calc(100% - .625rem);
  transform: rotate(6deg);
}
.home-section { margin-block: clamp(4rem, 8vw, 6.5rem); }
.section-title {
  text-align: center;
  font-size: clamp(1.6rem, 3.7vw, 2.35rem);
  font-weight: 700;
  line-height: 1.25;
}
.section-intro {
  margin-top: .75rem;
  color: var(--course-muted);
  text-align: center;
  text-wrap: balance;
  line-height: 1.75;
}
@media (max-width: 767px) {
  .perched { width: 3.25rem; right: .5rem; bottom: calc(100% - .375rem); }
}
</style>
