<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight } from '@lucide/vue'
import { lessons, type Lesson } from '../data/lessons'

const selected = ref(['11', '12'])
const chapters = computed(() => selected.value.map(num => lessons[Number(num) - 1]))
const rows = [
  { label: '技术目标', key: 'topic' },
  { label: '课后练习', key: 'task' },
  { label: '验收标准', key: 'pass' },
] as const

function detail(lesson: Lesson, key: 'topic' | 'task') {
  return lesson[key].replaceAll('`', '')
}
</script>

<template>
  <div class="py-4">
    <h1 class="text-3xl font-bold">章节对比</h1>
    <p class="mt-2 text-[var(--course-muted)]">选择两章，对照技术目标、课后练习和验收标准。</p>

    <div class="my-8 grid gap-4 sm:grid-cols-2">
      <label v-for="(side, index) in ['A', 'B']" :key="side" class="min-w-0 text-sm font-medium">
        章节 {{ side }}
        <select v-model="selected[index]"
          class="mt-2 block min-h-11 w-full cursor-pointer appearance-auto rounded-lg border border-[var(--course-line)] bg-[var(--course-paper)] px-3 py-2.5 transition-colors hover:border-[var(--course-sky)]">
          <option v-for="item in lessons" :key="item.num" :value="item.num" :disabled="item.num === selected[1 - index]">
            {{ item.num }} · {{ item.short }}
          </option>
        </select>
      </label>
    </div>

    <div class="divide-y divide-[var(--course-line)] rounded-xl border border-[var(--course-line)] [overflow-wrap:anywhere]">
      <div class="grid gap-4 p-4 sm:grid-cols-2 sm:gap-8 sm:p-5">
        <a v-for="lesson in chapters" :key="lesson.num" :href="'#' + lesson.num"
          class="group flex items-center justify-between gap-3 rounded-md">
          <div>
            <span class="text-xs text-[var(--course-muted)]">第 {{ lesson.num }} 章</span>
            <h2 class="mt-1 font-semibold leading-6 group-hover:underline">{{ lesson.title }}</h2>
          </div>
          <ArrowRight :size="16" class="shrink-0 text-[var(--course-muted)] group-hover:text-[var(--course-ink)]" />
        </a>
      </div>
      <section v-for="row in rows" :key="row.key">
        <h3 class="border-b border-[var(--course-line)] bg-[var(--course-soft)] px-4 py-2 text-sm font-medium sm:px-5">
          {{ row.label }}
        </h3>
        <div class="grid gap-4 p-4 text-sm leading-7 sm:grid-cols-2 sm:gap-8 sm:p-5">
          <div v-for="lesson in chapters" :key="lesson.num">
            <span class="text-xs text-[var(--course-muted)] sm:sr-only">第 {{ lesson.num }} 章</span>
            <ul v-if="row.key === 'pass'" class="list-disc space-y-2 pl-4 marker:text-[var(--course-muted)]">
              <li v-for="item in lesson.pass" :key="item">{{ item.replaceAll('`', '') }}</li>
            </ul>
            <p v-else>{{ detail(lesson, row.key) }}</p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
