<script setup lang="ts">
import { ArrowRight, FlaskConical } from '@lucide/vue'
import { lessonGroups, lessons, labChapters, optionalChapters } from '../data/lessons'
</script>

<template>
  <div class="py-4">
    <header class="mb-8">
      <h1 class="text-3xl font-bold">学习路径</h1>
      <p class="mt-2 max-w-2xl text-[var(--course-muted)]">32 章围绕同一个调研任务。从手工查证和请求报文开始，搭出 Pi 风格 Agent Core，再逐步做成 DSH 风格的插件化工具。</p>
    </header>
    <div class="grid gap-3 sm:grid-cols-2">
      <a href="#01" class="group flex items-start gap-3 rounded-xl border border-[var(--course-line)] p-4 transition-colors hover:bg-[var(--course-soft)]">
        <span class="mt-1 size-3 shrink-0 rounded-full bg-zinc-500" />
        <span class="min-w-0"><span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--course-muted)]">第 0 步 · 留下对照稿</span><span class="mt-1 block font-semibold">先自己完成一次调研</span><span class="mt-1 block text-sm leading-6 text-[var(--course-muted)]">查目录、读源码，记录哪些判断有原文支持。</span></span>
        <ArrowRight :size="16" class="mt-1 shrink-0 text-[var(--course-muted)] group-hover:text-[var(--course-ink)]" />
      </a>
      <a href="#32" class="group flex items-start gap-3 rounded-xl border border-[var(--course-line)] p-4 transition-colors hover:bg-[var(--course-soft)]">
        <span class="mt-1 size-3 shrink-0 rounded-full bg-rose-500" />
        <span class="min-w-0"><span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--course-muted)]">最终交付 · 和手稿核对</span><span class="mt-1 block font-semibold">让 Agent 独立完成同一个任务</span><span class="mt-1 block text-sm leading-6 text-[var(--course-muted)]">比对来源、操作记录、报告写入和人的最后验收。</span></span>
        <ArrowRight :size="16" class="mt-1 shrink-0 text-[var(--course-muted)] group-hover:text-[var(--course-ink)]" />
      </a>
    </div>
    <div class="mt-8 grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <section v-for="(group, index) in lessonGroups" :key="group.start"
        class="overflow-hidden rounded-xl border border-[var(--course-line)] border-l-4 bg-[var(--course-bg)]"
        :style="{ borderLeftColor: group.color }">
        <header class="flex items-start justify-between gap-3 border-b border-[var(--course-line)] px-4 py-4">
          <div class="flex min-w-0 items-start gap-2.5">
            <span class="mt-1 size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: group.color }" />
            <div>
              <h2 class="font-semibold leading-6">{{ group.title }}</h2>
              <p class="mt-1 text-xs text-[var(--course-muted)]">{{ group.section }} · {{ group.end - group.start + 1 }} 章</p>
            </div>
          </div>
          <span class="shrink-0 font-mono text-xs tabular-nums text-[var(--course-muted)]">
            {{ lessons[group.start - 1].num }}<template v-if="group.start !== group.end">–{{ lessons[group.end - 1].num }}</template>
          </span>
        </header>
        <ol class="space-y-0.5 p-2">
          <li v-for="item in lessons.slice(group.start - 1, group.end)" :key="item.num">
            <a :href="'#' + item.num" class="group flex min-w-0 items-center gap-2.5 rounded-md px-2.5 py-2 transition-colors hover:bg-[var(--course-soft)]">
              <span class="w-6 shrink-0 font-mono text-xs text-[var(--course-muted)]">{{ item.num }}</span>
              <span class="min-w-0 flex-1">
                <span class="block font-medium leading-5 group-hover:underline">{{ item.short }}</span>
                <span class="mt-0.5 block text-xs leading-5 text-[var(--course-muted)]">{{ item.topic }}</span>
              </span>
              <FlaskConical v-if="labChapters.has(Number(item.num))" :size="14" class="shrink-0 text-[var(--course-muted)]" aria-label="互动实验" />
              <span v-if="optionalChapters.has(Number(item.num))" class="shrink-0 rounded bg-[var(--course-soft)] px-1.5 py-0.5 text-[10px] text-[var(--course-muted)]">选做</span>
            </a>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>
