<script setup lang="ts">
import { labChapters, lessonGroups, lessons, optionalChapters } from '../data/lessons'
</script>

<template>
  <div class="py-4">
    <h1 class="text-3xl font-bold">课程结构</h1>
    <p class="mt-2 mb-10 text-[var(--course-muted)]">六个阶段，先写出 Pi 风格的 Agent Core，再用 DSH 风格的插件完成独立调研。</p>

    <div class="space-y-10">
      <section v-for="(group, index) in lessonGroups" :key="group.start"
        class="border-t border-[var(--course-line)]">
        <header class="flex items-center gap-3 py-4">
          <span class="size-3 shrink-0 rounded-full" :style="{ backgroundColor: group.color }" />
          <div>
            <h2 class="text-lg font-bold sm:text-xl">
              <span class="mr-1 font-mono text-[var(--course-muted)]">0{{ index + 1 }}</span>
              {{ group.title }}
            </h2>
            <p class="mt-1 text-sm text-[var(--course-muted)]">{{ group.section }} · {{ group.end - group.start + 1 }} 章</p>
          </div>
        </header>
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <a v-for="item in lessons.slice(group.start - 1, group.end)" :key="item.num" :href="'#' + item.num"
            class="rounded-lg bg-[var(--course-paper)] p-4 transition-colors only:col-span-full hover:bg-[var(--course-soft)] hover:text-[var(--c-brand)]">
            <div class="flex items-center justify-between gap-2 text-xs text-[var(--course-muted)]">
              <span class="font-mono">第 {{ item.num }} 章</span>
              <span v-if="labChapters.has(Number(item.num))">互动实验</span>
              <span v-else-if="optionalChapters.has(Number(item.num))">选做</span>
            </div>
            <h3 class="mt-2 font-semibold">{{ item.short }}</h3>
            <p class="mt-1 text-xs leading-5 text-[var(--course-muted)]">{{ item.topic.replaceAll('`', '') }}</p>
          </a>
        </div>
      </section>
    </div>
  </div>
</template>
