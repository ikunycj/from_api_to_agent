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
      <a href="#01" class="group flex items-start justify-between gap-3 rounded-lg bg-[var(--course-paper)] p-5 transition-colors hover:bg-[var(--course-soft)]">
        <span class="min-w-0">
          <span class="text-sm font-medium text-[var(--c-brand)]">第 01 章 · 留下对照稿</span>
          <span class="mt-1 block font-semibold">先自己完成一次调研</span>
          <span class="mt-1 block text-balance text-sm leading-6 text-[var(--course-muted)]">查目录、读源码，记录哪些判断有原文支持。</span>
        </span>
        <ArrowRight :size="16" class="mt-1 shrink-0 text-[var(--course-muted)] group-hover:text-[var(--course-ink)]" />
      </a>
      <a href="#32" class="group flex items-start justify-between gap-3 rounded-lg bg-[var(--course-paper)] p-5 transition-colors hover:bg-[var(--course-soft)]">
        <span class="min-w-0">
          <span class="text-sm font-medium text-[var(--c-brand)]">第 32 章 · 和手稿核对</span>
          <span class="mt-1 block font-semibold">让 Agent 独立完成同一个任务</span>
          <span class="mt-1 block text-balance text-sm leading-6 text-[var(--course-muted)]">比对来源、操作记录、报告写入和人的最后验收。</span>
        </span>
        <ArrowRight :size="16" class="mt-1 shrink-0 text-[var(--course-muted)] group-hover:text-[var(--course-ink)]" />
      </a>
    </div>
    <div class="mt-8 divide-y divide-[var(--course-line)] border-y border-[var(--course-line)]">
      <section v-for="group in lessonGroups" :key="group.start"
        class="grid gap-3 py-5 lg:grid-cols-[14rem_1fr] xl:grid-cols-[16rem_1fr]">
        <header class="flex items-start gap-3 pt-2">
          <span class="mt-1.5 size-3 shrink-0 rounded-full" :style="{ backgroundColor: group.color }" />
          <div>
            <h2 class="text-lg font-semibold leading-6">{{ group.title }}</h2>
            <p class="mt-1 text-sm text-[var(--course-muted)]">{{ group.section }} · {{ group.end - group.start + 1 }} 章</p>
          </div>
        </header>
        <ol>
          <li v-for="item in lessons.slice(group.start - 1, group.end)" :key="item.num">
            <a :href="'#' + item.num" class="group grid min-h-11 grid-cols-[2rem_1fr_auto] items-center gap-x-2 gap-y-1 rounded-lg px-2 py-2 transition-colors hover:bg-[var(--course-soft)] xl:grid-cols-[2rem_12rem_1fr_auto]">
              <span class="font-mono text-xs text-[var(--course-muted)]">{{ item.num }}</span>
              <span class="font-medium group-hover:text-[var(--c-brand)]">{{ item.short }}</span>
              <span class="col-start-2 text-sm text-[var(--course-muted)] [overflow-wrap:anywhere] xl:col-start-3">{{ item.topic.replaceAll('`', '') }}</span>
              <span class="col-start-3 row-start-1 text-[var(--c-brand)] xl:col-start-4">
                <FlaskConical v-if="labChapters.has(Number(item.num))" :size="15" aria-label="互动实验" />
                <span v-else-if="optionalChapters.has(Number(item.num))" class="text-xs">选做</span>
              </span>
            </a>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>
