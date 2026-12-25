<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { withBase } from 'vitepress'
import { ArrowRight, ChevronDown, CircleCheck, FlaskConical } from '@lucide/vue'
import { labChapters, lessonGroups, lessons, type Lesson } from '../data/lessons'
import { useProgress } from '../composables/useProgress'

const steps = [
  { start: 1, end: 11, image: 'terminal', title: '先自己做一次', detail: '从手工调研到调用工具' },
  { start: 12, end: 18, image: 'loop', title: '写出工具循环', detail: 'Pi 风格的 Agent Core' },
  { start: 19, end: 32, image: 'branch', title: '让 Agent 出发', detail: '从 DSH 插件到独立交付' },
]
const filters = ['全部章节', '基础篇', '进阶篇', '互动实验'] as const
const filter = ref<typeof filters[number]>('全部章节')
const collapsed = ref(new Set<number>())
const { state } = useProgress(lessons)
const groups = computed(() => lessonGroups.map(group => {
  const items = lessons.slice(group.start - 1, group.end).filter(lesson =>
    filter.value === '全部章节' || filter.value === group.section ||
    (filter.value === '互动实验' && labChapters.has(Number(lesson.num))),
  )
  return { ...group, items }
}).filter(group => group.items.length))

function progress(lesson: Lesson) {
  const saved = state[Number(lesson.num)]
  if (!saved) return ''
  const correct = saved.answer === lesson.key
  const checked = lesson.pass.every((_, index) => saved.checks[index])
  if (correct && checked) return '已完成'
  if (correct) return '已答对'
  if (checked) return '已自查'
  return ''
}

function toggle(start: number) {
  if (collapsed.value.has(start)) collapsed.value.delete(start)
  else collapsed.value.add(start)
}

async function jumpToStep(step: typeof steps[number]) {
  filter.value = '全部章节'
  for (const group of lessonGroups) {
    if (group.start >= step.start && group.start <= step.end) collapsed.value.delete(group.start)
  }
  await nextTick()
  const heading = document.getElementById('directory-group-' + step.start)
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <section aria-labelledby="path-title" class="border-t border-[var(--course-line)] py-14 text-center sm:py-20">
    <h2 id="path-title" class="text-3xl font-bold sm:text-4xl">学习路线</h2>
    <p class="mt-3 text-balance leading-7 text-[var(--course-muted)]">同一份调研，从你亲手完成，到交给 Agent。</p>
    <div class="mt-8 grid gap-4 sm:mt-12 sm:grid-cols-3">
      <div v-for="(step, index) in steps" :key="step.start" class="relative">
        <button type="button" class="route-step group" @click="jumpToStep(step)">
          <img :src="withBase('/xiaoba/' + step.image + '.svg')" width="124" height="124" alt="" class="w-20 sm:w-28 lg:w-[124px]" />
          <span class="block">
            <span class="block text-lg font-semibold group-hover:text-[var(--c-brand)] sm:text-xl">{{ step.title }}</span>
            <span class="mt-1 block text-sm text-[var(--course-muted)] sm:text-[15px]">{{ step.detail }}</span>
            <span class="mt-2 inline-flex items-center gap-1.5 text-sm tabular-nums text-[var(--c-brand)] group-hover:underline">
              第 {{ lessons[step.start - 1].num }}–{{ lessons[step.end - 1].num }} 章 <ArrowRight :size="15" aria-hidden="true" />
            </span>
          </span>
        </button>
        <svg v-if="index < steps.length - 1" class="pointer-events-none absolute top-12 left-[calc(100%+0.5rem)] hidden w-1/3 -translate-x-1/2 text-[var(--course-sky)] sm:block"
          viewBox="0 0 124 42" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M4 26Q58 -3 118 26" stroke-dasharray="2 8" />
          <path d="m111 16 8 10-13 2" stroke-linejoin="round" />
        </svg>
      </div>
    </div>
    <a href="#01" class="mt-9 inline-flex min-h-11 items-center gap-3 rounded-lg bg-[var(--c-brand)] px-5 text-[15px] font-medium text-[var(--course-on-brand)] hover:bg-[var(--c-brand-dark)]">
      开始学习 <ArrowRight :size="18" aria-hidden="true" />
    </a>
  </section>

  <section id="course-directory" aria-labelledby="directory-title" class="border-t border-[var(--course-line)] py-12 sm:py-16">
    <div class="flex flex-wrap items-baseline justify-between gap-3">
      <h2 id="directory-title" class="text-3xl font-bold">课程目录</h2>
      <span class="text-sm text-[var(--course-muted)]" aria-live="polite">{{ groups.length }} 个阶段 · {{ groups.reduce((total, group) => total + group.items.length, 0) }} 章</span>
    </div>
    <div class="mt-6 flex justify-between border-b border-[var(--course-line)] sm:justify-start sm:gap-10" role="group" aria-label="筛选章节">
      <button v-for="item in filters" :key="item" type="button" :aria-pressed="filter === item"
        class="min-h-12 border-b-2 border-transparent text-sm text-[var(--course-muted)] hover:text-[var(--c-brand)] aria-pressed:border-[var(--c-brand)] aria-pressed:font-semibold aria-pressed:text-[var(--c-brand)] sm:text-base"
        @click="filter = item; collapsed.clear()">{{ item }}</button>
    </div>
    <section v-for="group in groups" :key="group.start" class="border-b border-[var(--course-line)] last:border-0">
      <h3>
        <button :id="'directory-group-' + group.start" type="button" class="directory-toggle"
          :aria-expanded="!collapsed.has(group.start)" :aria-controls="'directory-items-' + group.start" @click="toggle(group.start)">
          <span class="size-2.5 shrink-0 rounded-full" :style="{ background: group.color }" />
          <span class="text-base font-semibold sm:text-lg">{{ group.title }}</span>
          <span class="ml-auto shrink-0 text-xs text-[var(--course-muted)] sm:text-sm">{{ group.items.length }} 章</span>
          <ChevronDown :size="18" class="shrink-0 text-[var(--course-muted)]" :class="{ '-rotate-90': collapsed.has(group.start) }" aria-hidden="true" />
        </button>
      </h3>
      <ol v-show="!collapsed.has(group.start)" :id="'directory-items-' + group.start" class="grid gap-x-12 pb-5 md:grid-cols-2">
        <li v-for="lesson in group.items" :key="lesson.num">
          <a :href="'#' + lesson.num" class="group flex min-h-[4.25rem] items-center gap-3 rounded-lg px-2 py-2 hover:bg-[var(--course-paper)] sm:gap-4">
            <span class="font-mono text-sm text-[var(--c-brand)]">{{ lesson.num }}</span>
            <span class="min-w-0 flex-1">
              <span class="flex items-center gap-2 font-medium group-hover:text-[var(--c-brand)]">
                {{ lesson.short }}
                <FlaskConical v-if="labChapters.has(Number(lesson.num))" :size="14" class="shrink-0 text-[var(--c-brand)]" aria-label="互动实验" />
              </span>
              <span class="mt-0.5 block text-sm text-[var(--course-muted)] [overflow-wrap:anywhere]">{{ lesson.topic.replaceAll('`', '') }}</span>
            </span>
            <span v-if="progress(lesson)" class="inline-flex shrink-0 items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
              <CircleCheck :size="15" aria-hidden="true" />{{ progress(lesson) }}
            </span>
            <ArrowRight v-else :size="16" class="shrink-0 text-[var(--course-muted)] group-hover:text-[var(--c-brand)]" aria-hidden="true" />
          </a>
        </li>
      </ol>
    </section>
  </section>
</template>

<style scoped>
.route-step {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 1.25rem;
  padding: .5rem;
  text-align: left;
  border-radius: .5rem;
}
.directory-toggle {
  display: flex;
  align-items: center;
  gap: .75rem;
  width: 100%;
  min-height: 4rem;
  padding-block: .75rem;
  text-align: left;
  scroll-margin-top: calc(var(--course-header) + 1rem);
}
.directory-toggle:hover { color: var(--c-brand); }
@media (min-width: 640px) {
  .route-step { flex-direction: column; text-align: center; gap: 1rem; }
}
</style>
