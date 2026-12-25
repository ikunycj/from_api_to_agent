<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CircleAlert, CircleCheck, ClipboardCheck, FileText, Moon, Sun,
  FlaskConical, Menu, Play, RotateCcw, Terminal, X, ListChecks,
} from '@lucide/vue'
import ApiPlayground from './ApiPlayground.vue'
import CourseCompare from './CourseCompare.vue'
import CourseHome from './CourseHome.vue'
import CourseLayers from './CourseLayers.vue'
import CourseTimeline from './CourseTimeline.vue'
import GenerationLab from './GenerationLab.vue'
import JsonViewer from './JsonViewer.vue'
import ResponseLab from './ResponseLab.vue'
import { assignment, labChapters, lessonGroups, lessons, optionalChapters } from '../data/lessons'
import { useProgress } from '../composables/useProgress'

type Page = 'home' | 'timeline' | 'compare' | 'layers' | 'lesson'
const { isDark } = useData()
const { answered, checked, get, setAnswer, setCheck, setIds } = useProgress(lessons)
const page = ref<Page>('home')
const currentChapter = ref(11)
const activeTab = ref<'learn' | 'lab' | 'quiz' | 'local'>('lab')
const mobileNav = ref(false)
const catalog = ref<HTMLElement>()
const collapsed = ref<number[]>([])
const labStep = ref(0)
const denied = ref(false)
const historyVisible = ref([true, true])
const toolIds = computed(() => get(11).ids ?? ['', ''])
const toolCheck = ref<boolean | null>(null)
const pageLinks = [
  { page: 'timeline', label: '学习路径' },
  { page: 'compare', label: '章节对比' },
  { page: 'layers', label: '课程结构' },
] as const
const lesson = computed(() => lessons[currentChapter.value - 1])
const current = computed(() => get(currentChapter.value))
const group = computed(() => lessonGroups.find((item) => currentChapter.value >= item.start && currentChapter.value <= item.end)!)
const chapterState = computed(() => current.value)
const isLab = computed(() => labChapters.has(currentChapter.value))
const quizAnswer = computed(() => chapterState.value.answer)
const completedChecklist = computed(() => lesson.value.pass.filter((_, index) => chapterState.value.checks[index]).length)

const localExamples: Partial<Record<number, { command: string; note: string }>> = {
  2: {
    command: 'bash examples/ch02-http-request/request.sh',
    note: '真实请求，可能产生费用。使用 curl 8.3+，先在终端设置 OPENAI_BASE_URL（含 /v1）、OPENAI_MODEL 和 OPENAI_API_KEY。',
  },
  8: {
    command: [
      'node examples/ch08-json/main.mjs --demo',
      'node examples/ch08-json/main.mjs --demo plain',
      'node examples/ch08-json/main.mjs --demo missing',
    ].join('\n'),
    note: '使用 Node.js 22+ 离线解析三组模拟回复。后两次会分别报正文格式错误和缺少来源。',
  },
  12: {
    command: 'node examples/ch12-agent-loop/main.mjs --demo',
    note: '使用 Node.js 22+。模拟模型不联网，输入 y 后会真实读取仓库里的 README.md。再运行一次，直接回车试试拒绝读取。',
  },
}
const localExample = computed(() => localExamples[currentChapter.value])
const files = [
  { id: 'call_A', path: 'README.md', text: '第一章，你会亲手完成一次调研，留下报告和操作记录。' },
  { id: 'call_B', path: 'docs/design/course-design.md', text: '每一章解决上一次调研中出现的一个具体问题。' },
]
const historyMessages = [
  { role: 'user', content: '课程介绍：从原始 HTTP 请求开始，逐步写出 Agent。' },
  { role: 'assistant', content: '这门课从 HTTP 请求讲到 Agent。' },
]
const assistantMessage = {
  role: 'assistant', content: null,
  tool_calls: files.map((file) => ({ id: file.id, type: 'function', function: { name: 'read_file', arguments: JSON.stringify({ path: file.path }) } })),
}
const requestHistory = computed(() => ({ messages: [
  ...historyMessages.filter((_, index) => historyVisible.value[index]),
  { role: 'user', content: '这门课从哪里开始？' },
]}))
const toolResults = [files[1], files[0]]
const request11 = computed(() => ({ messages: [
  { role: 'user', content: '请各摘录一句介绍本课调研任务的原文。' }, assistantMessage,
  ...toolResults.flatMap((file, index) => toolIds.value[index]
    ? [{ role: 'tool', tool_call_id: toolIds.value[index], content: file.text }]
    : []),
]}))
const loopStates = [
  ['发出问题', { messages: [{ role: 'user', content: '根据 README.md，第一章要做什么？' }] }, '第一轮请求 · 仅展示 messages'],
  ['模型提出读取', { message: { ...assistantMessage, tool_calls: [assistantMessage.tool_calls[0]] }, finish_reason: 'tool_calls' }, '第一轮响应 · choices[0]'],
  ['确认读取 README.md', { name: 'read_file', path: 'README.md', allowed: ['README.md', 'docs/design/course-design.md'] }, '本地校验 · 等待本次授权'],
  ['程序读取并配对', { role: 'tool', tool_call_id: 'call_A', content: files[0].text }, '本地结果 · 尚未发送给模型'],
  ['追加结果，再次请求', { messages: [{ role: 'user', content: '根据 README.md，第一章要做什么？' }, { ...assistantMessage, tool_calls: [assistantMessage.tool_calls[0]] }, { role: 'tool', tool_call_id: 'call_A', content: files[0].text }] }, '第二轮请求 · 仅展示 messages'],
  ['模型回答，循环停止', { message: { role: 'assistant', content: '第一章要亲手调研，留下报告和操作记录。' }, finish_reason: 'stop' }, '第二轮响应 · choices[0]'],
] as const

function readHash() {
  mobileNav.value = false
  const value = Number(window.location.hash.slice(1))
  if (Number.isInteger(value) && value >= 1 && value <= 32) {
    page.value = 'lesson'
    selectChapter(value)
    return
  }
  const route = window.location.hash.slice(1)
  if (route === 'timeline' || route === 'compare' || route === 'layers') page.value = route
  else page.value = 'home'
}
function selectChapter(chapter: number) {
  currentChapter.value = chapter
  activeTab.value = labChapters.has(chapter) ? 'lab' : 'learn'
  labStep.value = 0
  denied.value = false
  mobileNav.value = false
  toolCheck.value = null
}
function openChapter(chapter: number) {
  window.location.hash = String(chapter).padStart(2, '0')
  page.value = 'lesson'
  selectChapter(chapter)
}
function navigate(route: Exclude<Page, 'lesson'>) {
  window.location.hash = route === 'home' ? '' : route
  if (page.value === route) window.scrollTo(0, 0)
  page.value = route
  mobileNav.value = false
}
function toggleTheme() { isDark.value = !isDark.value }
function toggleGroup(start: number) { collapsed.value = collapsed.value.includes(start) ? collapsed.value.filter((item) => item !== start) : [...collapsed.value, start] }
function isCollapsed(start: number) { return collapsed.value.includes(start) }
function selectTab(tab: typeof activeTab.value) { activeTab.value = tab }
function submitAnswer(answer: number) { setAnswer(currentChapter.value, answer) }
function updateCheck(index: number, value: boolean) { setCheck(currentChapter.value, index, value) }
function updateToolId(index: number, value: string) {
  const ids = [...toolIds.value]
  ids[index] = value
  toolCheck.value = null
  setIds(11, ids)
}
function checkToolResults() { toolCheck.value = toolResults.every((file, index) => toolIds.value[index] === file.id) }
function resetLab() {
  if (currentChapter.value === 11) {
    toolCheck.value = null
    setIds(11, ['', ''])
    return
  }
  labStep.value = 0
  denied.value = false
}
watch([page, currentChapter], () => {
  window.scrollTo(0, 0)
  if (page.value === 'lesson') {
    catalog.value?.querySelector('a[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
  }
}, { flush: 'post' })

function previousChapter() { openChapter(currentChapter.value - 1) }
function nextChapter() { openChapter(currentChapter.value + 1) }
onMounted(() => {
  readHash()
  window.addEventListener('hashchange', readHash)
})
onUnmounted(() => window.removeEventListener('hashchange', readHash))
</script>

<template>
  <div class="course-app" :class="{ 'course-home': page === 'home' }" @keydown.esc="mobileNav = false">
    <header class="sticky top-0 z-40 border-b border-[var(--course-line)] bg-[var(--course-bg)]">
      <div class="mx-auto flex h-[calc(var(--course-header)-1px)] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8"
        :class="{ 'max-w-[78rem]': page === 'home' }">
        <a href="#" class="min-w-0 rounded-md" @click.prevent="navigate('home')">
          <img :src="withBase('/xiaoba/logo.svg')" width="568" height="96" alt="From API to Agent"
            class="w-56 max-w-full lg:w-64" />
        </a>
        <nav class="flex shrink-0 items-center gap-1 md:text-sm lg:gap-3 lg:text-base" aria-label="主导航">
          <div class="hidden items-center lg:gap-3 md:flex">
            <a v-for="item in pageLinks" :key="item.page" :href="'#' + item.page"
              :aria-current="page === item.page ? 'page' : undefined" class="course-nav-link"
              @click.prevent="navigate(item.page)">{{ item.label }}</a>
            <span class="mx-1 h-5 border-l border-[var(--course-line)]" />
            <a href="https://github.com/ikunycj/From-API-to-Agent" target="_blank" rel="noopener noreferrer" class="course-nav-link">
              GitHub <ArrowUpRight :size="18" class="text-[var(--c-brand)]" aria-hidden="true" />
            </a>
            <a href="https://xiaoba.blog/" target="_blank" rel="noopener noreferrer" class="course-nav-link">
              小八博客 <ArrowUpRight :size="18" class="text-[var(--c-brand)]" aria-hidden="true" />
            </a>
          </div>
          <button class="flex size-11 items-center justify-center rounded-lg hover:bg-[var(--course-soft)]"
            :aria-label="isDark ? '切换浅色模式' : '切换深色模式'" :aria-pressed="isDark" @click="toggleTheme">
            <Sun v-if="isDark" :size="19" /><Moon v-else :size="19" />
          </button>
          <button class="flex size-11 items-center justify-center rounded-lg hover:bg-[var(--course-soft)] md:hidden"
            :aria-label="mobileNav ? '关闭课程目录' : '打开课程目录'" :aria-expanded="mobileNav" @click="mobileNav = !mobileNav">
            <X v-if="mobileNav" :size="22" /><Menu v-else :size="22" />
          </button>
        </nav>
      </div>
    </header>
    <div v-if="mobileNav" class="fixed inset-0 z-30 bg-black/30 md:hidden" @click="mobileNav = false" />
    <div class="md:flex md:items-start">
    <aside v-if="page !== 'home' || mobileNav" ref="catalog"
      class="fixed bottom-0 left-0 top-[var(--course-header)] z-40 w-[min(19rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain scroll-pt-28 scroll-pb-10 border-r border-[var(--course-line)] bg-[var(--course-paper)] px-3 pb-5 md:sticky md:z-10 md:h-[calc(100dvh-var(--course-header))] md:w-60 md:shrink-0 lg:w-64"
      :class="{ 'max-md:hidden': !mobileNav, 'md:hidden': page === 'home' }">
      <div class="sticky top-0 z-10 bg-[var(--course-paper)] pt-5">
        <div class="flex items-center justify-between px-2">
          <span class="font-semibold">课程目录</span>
          <span class="text-xs text-[var(--course-muted)]">{{ lessons.length }} 章</span>
        </div>
        <div class="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-b border-[var(--course-line)] px-2 pb-4 text-xs tabular-nums text-[var(--course-muted)]">
          <span class="flex items-center gap-1" title="答对的随堂题">
            <CircleCheck :size="15" />答对 <b class="text-[var(--course-ink)]">{{ answered }}/{{ lessons.length }}</b>
          </span>
          <span class="flex items-center gap-1" title="完成的课后自查">
            <ClipboardCheck :size="15" />自查 <b class="text-[var(--course-ink)]">{{ checked }}/{{ lessons.length }}</b>
          </span>
        </div>
      </div>
      <nav class="grid border-b border-[var(--course-line)] py-2 text-sm md:hidden" aria-label="课程页面">
        <a v-for="item in pageLinks" :key="item.page" :href="'#' + item.page" class="course-nav-link"
          :aria-current="page === item.page ? 'page' : undefined" @click.prevent="navigate(item.page)">{{ item.label }}</a>
        <a href="https://github.com/ikunycj/From-API-to-Agent" target="_blank" rel="noopener noreferrer" class="course-nav-link">
          GitHub <ArrowUpRight :size="16" aria-hidden="true" />
        </a>
        <a href="https://xiaoba.blog/" target="_blank" rel="noopener noreferrer" class="course-nav-link">
          小八博客 <ArrowUpRight :size="16" aria-hidden="true" />
        </a>
      </nav>
      <section v-for="section in lessonGroups" :key="section.start" class="mt-4">
        <button class="flex w-full items-center gap-2 rounded-md px-2 py-2 min-h-11 text-left text-xs font-semibold md:min-h-9 text-[var(--course-muted)] hover:bg-[var(--course-soft)]"
          :aria-expanded="!isCollapsed(section.start)" @click="toggleGroup(section.start)">
          <span class="size-2 rounded-full" :style="{ backgroundColor: section.color }" /><span class="min-w-0 flex-1 truncate">{{ section.title }}</span>
          <span class="text-[10px]">{{ lessons[section.start - 1].num }}<template v-if="section.start !== section.end">–{{ lessons[section.end - 1].num }}</template></span>
        </button>
        <ul v-show="!isCollapsed(section.start)" class="mt-0.5 space-y-0.5">
          <li v-for="item in lessons.slice(section.start - 1, section.end)" :key="item.num">
            <a :href="'#' + item.num" :aria-current="page === 'lesson' && Number(item.num) === currentChapter ? 'page' : undefined"
              class="flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm md:min-h-9 text-[var(--course-muted)] transition-colors hover:bg-[var(--course-soft)] hover:text-[var(--course-ink)] aria-[current=page]:bg-[var(--course-wash)] aria-[current=page]:font-semibold aria-[current=page]:text-[var(--c-brand)]"
              @click.prevent="openChapter(Number(item.num))">
              <span class="w-6 shrink-0 font-mono text-[11px] tabular-nums">{{ item.num }}</span>
              <span class="min-w-0 flex-1 truncate">{{ item.short }}</span>
              <FlaskConical v-if="labChapters.has(Number(item.num))" :size="13" class="shrink-0 opacity-50" />
              <CircleCheck v-else-if="get(Number(item.num)).answer === item.key" :size="13" class="shrink-0 text-emerald-600" />
            </a>
          </li>
        </ul>
      </section>
    </aside>

    <main class="mx-auto w-full min-w-0 md:flex-1" :class="{ 'max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8': page !== 'home' }">
      <CourseHome v-if="page === 'home'" />
      <CourseTimeline v-else-if="page === 'timeline'" />
      <CourseCompare v-else-if="page === 'compare'" />
      <CourseLayers v-else-if="page === 'layers'" />
      <div v-else class="mx-auto max-w-5xl py-2">
        <div class="mb-5 flex items-center gap-2 text-xs text-[var(--course-muted)]">
          <button class="hover:text-[var(--course-ink)] hover:underline" @click="navigate('timeline')">学习路径</button>
          <span aria-hidden="true">›</span><span class="hidden sm:inline">{{ group.title }}</span><span aria-hidden="true" class="hidden sm:inline">›</span>
          <b class="text-[var(--course-ink)]">第 {{ lesson.num }} 章</b>
          <span v-if="optionalChapters.has(currentChapter)" class="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">选做</span>
          <div class="ml-auto flex shrink-0 gap-1">
            <el-button text size="small" aria-label="上一章" :disabled="currentChapter === 1" @click="previousChapter"><ArrowLeft :size="16" /></el-button>
            <el-button text size="small" aria-label="下一章" :disabled="currentChapter === 32" @click="nextChapter"><ArrowRight :size="16" /></el-button>
          </div>
        </div>
        <h1 class="max-w-4xl text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{{ lesson.title }}</h1>
        <p class="mt-2 text-sm font-medium text-[var(--course-muted)]">{{ lesson.topic }}</p>
        <div class="mt-5">
          <el-tabs :model-value="activeTab" class="course-tabs" @tab-change="selectTab($event as typeof activeTab)">
            <el-tab-pane name="learn"><template #label><span class="inline-flex items-center gap-1.5"><BookOpen :size="15" />讲解</span></template></el-tab-pane>
            <el-tab-pane v-if="isLab" name="lab"><template #label><span class="inline-flex items-center gap-1.5"><FlaskConical :size="15" />互动实验</span></template></el-tab-pane>
            <el-tab-pane name="quiz"><template #label><span class="inline-flex items-center gap-1.5"><CircleAlert :size="15" />随堂题</span></template></el-tab-pane>
            <el-tab-pane name="local"><template #label><span class="inline-flex items-center gap-1.5"><Terminal :size="15" />课后验收</span></template></el-tab-pane>
          </el-tabs>
        </div>
        <section v-if="activeTab === 'learn'" class="max-w-3xl py-5">
          <h2 class="text-lg font-semibold">这次要解决什么？</h2>
          <p class="mt-3 leading-8">{{ lesson.q }}</p>
          <h3 class="mt-7 text-sm font-semibold">动手观察</h3><p class="mt-2 leading-7 text-[var(--course-muted)]">{{ lesson.lab }}。</p>
          <h3 class="mt-7 text-sm font-semibold">判断依据</h3><p class="mt-2 leading-7 text-[var(--course-muted)]">{{ lesson.why }}</p>
          <section v-if="currentChapter === 1 || currentChapter === 32" class="mt-7 rounded-lg bg-[var(--course-paper)] p-5">
            <h3 class="flex items-center gap-3 font-semibold">
              <img :src="withBase('/xiaoba/branch.svg')" alt="" width="52" height="52" />调研任务
            </h3>
            <p class="mt-2 leading-7 text-[var(--course-muted)] [overflow-wrap:anywhere]">{{ assignment }}</p>
          </section>
          <el-button type="primary" class="mt-6" @click="selectTab(isLab ? 'lab' : 'quiz')">{{ isLab ? '开始实验' : '试做随堂题' }} <ArrowRight :size="16" /></el-button>
        </section>
        <section v-else-if="activeTab === 'quiz'" class="max-w-3xl py-5">
          <div class="mb-5 rounded-xl border border-[var(--course-line)] p-5 sm:p-6">
            <p class="text-xs font-medium text-[var(--course-muted)]">随堂题 · 选择一个最有依据的判断</p>
            <h2 class="mt-3 text-lg font-semibold leading-8">{{ lesson.q }}</h2>
            <div class="mt-4 space-y-2">
              <button v-for="(answer, index) in lesson.answers" :key="answer"
                :class="['flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm leading-7 transition-colors', quizAnswer === index ? (quizAnswer === lesson.key ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200' : 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-200') : 'border-[var(--course-line)] hover:bg-[var(--course-soft)]']"
                :aria-pressed="quizAnswer === index" @click="submitAnswer(index)">
                <b class="font-mono text-xs text-[var(--course-muted)]">{{ String.fromCharCode(65 + index) }}</b><span>{{ answer }}</span>
              </button>
            </div>
            <el-alert v-if="quizAnswer !== undefined" :type="quizAnswer === lesson.key ? 'success' : 'warning'" :closable="false" class="mt-4"><template #title>{{ quizAnswer === lesson.key ? '回答正确。' : '再想一想。' }}{{ lesson.why }}</template></el-alert>
          </div>
          <el-button @click="selectTab('local')">查看课后任务 <ArrowRight :size="16" /></el-button>
        </section>
        <section v-else-if="activeTab === 'local'" class="max-w-3xl py-5">
          <div class="rounded-xl border border-[var(--course-line)] p-5 sm:p-6">
            <h2 class="text-lg font-semibold">{{ currentChapter === 1 ? '手工调研' : currentChapter === 32 ? '独立交付' : '本机实作' }}</h2>
            <p class="mt-3 leading-8">{{ lesson.task }}</p>
            <div v-if="localExample" class="mt-6 grid gap-2">
              <h3 class="text-sm font-semibold">在仓库根目录运行</h3>
              <p class="text-sm leading-6 text-[var(--course-muted)]">{{ localExample.note }}</p>
              <pre class="overflow-auto whitespace-pre-wrap rounded-lg bg-[var(--course-code)] p-4 text-xs leading-6 text-sky-50 [overflow-wrap:anywhere]"><code>{{ localExample.command }}</code></pre>
            </div>
            <div class="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--course-line)] pt-5">
              <h3 class="text-sm font-semibold">验收清单</h3><span class="text-xs tabular-nums text-[var(--course-muted)]">{{ completedChecklist }} / {{ lesson.pass.length }} 项已自查</span>
            </div>
            <div class="mt-1 divide-y divide-[var(--course-line)]">
              <label v-for="(item, index) in lesson.pass" :key="item" class="flex cursor-pointer items-start gap-3 py-4 text-sm leading-7">
                <el-checkbox :model-value="!!chapterState.checks[index]" :aria-label="item" @change="updateCheck(index, $event as boolean)" />
                <span :class="chapterState.checks[index] ? 'text-emerald-700 dark:text-emerald-400' : ''">{{ item }}</span>
              </label>
            </div>
            <p class="mt-4 text-xs leading-6 text-[var(--course-muted)]">本机自查由你确认，网页不会访问你的文件或运行你的代码。</p>
          </div>
          <el-button class="mt-5" @click="selectTab('quiz')">回看随堂题 <ArrowRight :size="16" /></el-button>
        </section>
        <ApiPlayground v-else-if="activeTab === 'lab' && currentChapter === 2" />
        <GenerationLab v-else-if="activeTab === 'lab' && currentChapter >= 4 && currentChapter <= 7" :key="currentChapter" :chapter="currentChapter" />
        <ResponseLab v-else-if="activeTab === 'lab' && currentChapter >= 8 && currentChapter <= 10" :key="currentChapter" :chapter="currentChapter" />
        <section v-else-if="activeTab === 'lab' && currentChapter === 3" class="grid items-start gap-5 py-5 lg:grid-cols-2">
          <div><h2 class="text-lg font-semibold">删掉介绍，答案还在吗？</h2><p class="mt-2 text-sm leading-7 text-[var(--course-muted)]">最后一句追问保持不变。试试只保留助手的回复，再把两条历史消息都删掉。</p>
            <div class="mt-4 divide-y divide-[var(--course-line)]">
              <label v-for="(message, index) in historyMessages" :key="index" class="flex items-start gap-3 py-3 text-sm"><el-checkbox v-model="historyVisible[index]" /><span class="min-w-0 leading-6"><b>{{ message.role }}</b><br>{{ message.content }}</span></label>
            </div>
            <p class="mt-4 text-sm">本轮追问　这门课从哪里开始？</p>
            <el-alert :type="historyVisible.some(Boolean) ? 'warning' : 'success'" :closable="false" class="mt-4"><template #title>{{ historyVisible.some(Boolean) ? '仍有线索。历史消息里提到了 HTTP 请求。' : '当前请求只剩问题。即使模型恰好猜对，也不能据此证明它保留了上一轮。' }}</template></el-alert>
          </div>
          <JsonViewer :value="requestHistory" label="messages" note="模拟请求片段 · 修改复选框后实时更新" />
        </section>
        <section v-else-if="activeTab === 'lab' && currentChapter === 11" class="grid items-start gap-5 py-5 lg:grid-cols-2">
          <div>
            <h2 class="text-lg font-semibold">把两段原文还给对应的调用</h2><p class="mt-2 text-sm leading-7 text-[var(--course-muted)]">模型先请求 README，再请求设计稿。你先读完了设计稿，该怎样回传两段原文？</p>
            <h3 class="mt-5 text-sm font-semibold">模型请求读取</h3>
            <div class="mt-2 divide-y divide-[var(--course-line)]">
              <div v-for="file in files" :key="file.id" class="flex items-center gap-2 py-3 font-mono text-sm [overflow-wrap:anywhere]"><FileText :size="16" class="shrink-0" /><span>{{ file.path }}</span><b class="ml-auto shrink-0 text-[var(--course-muted)]">{{ file.id }}</b></div>
            </div>
            <h3 class="mt-5 text-sm font-semibold">你拿到的原文</h3>
            <div class="mt-2 space-y-2.5">
              <div v-for="(file, index) in toolResults" :key="file.id" class="lab-result-row rounded-lg border border-[var(--course-line)] p-3 text-sm leading-6">
                <span>{{ file.text }}</span>
                <select :value="toolIds[index]" :aria-label="'第 ' + (index + 1) + ' 段原文的调用 ID'" class="w-full rounded-md border border-[var(--course-line)] bg-[var(--course-bg)] px-2 py-2 text-sm sm:w-28" @change="updateToolId(index, ($event.target as HTMLSelectElement).value)">
                  <option disabled value="">选择 ID</option><option value="call_A">call_A</option><option value="call_B">call_B</option>
                </select>
              </div>
            </div>
            <el-alert v-if="toolCheck !== null" :type="toolCheck ? 'success' : 'warning'" :closable="false" class="mt-4"><template #title>{{ toolCheck ? '两条结果都能按 ID 追溯到正确文件。' : '配对不正确。检查每一条工具结果对应的 tool_call_id。' }}</template></el-alert>
            <div class="mt-4 flex flex-wrap gap-2"><el-button type="primary" :disabled="!(toolIds[0] && toolIds[1])" @click="checkToolResults"><ListChecks :size="15" />检查配对</el-button><el-button text @click="resetLab"><RotateCcw :size="15" />重置</el-button></div>
          </div>
          <JsonViewer :value="request11" label="messages" note="模拟请求片段 · 使用 tool_call_id 配对工具结果" />
        </section>
        <section v-else-if="activeTab === 'lab' && currentChapter === 12" class="grid items-start gap-5 py-5 lg:grid-cols-2">
          <div>
            <div class="flex items-center gap-3">
              <img :src="withBase('/xiaoba/loop.svg')" alt="" width="64" height="64" />
              <div>
                <p class="text-sm font-medium text-[var(--c-brand)]">Agent Loop</p>
                <h2 class="text-lg font-semibold">把上一章的操作写成循环</h2>
              </div>
            </div>
            <p class="mt-3 text-sm leading-7 text-[var(--course-muted)]">逐步查看模拟请求。哪一步需要你决定？哪一步模型才拿到原文？真实读取请到课后验收运行本机示例。</p>
            <ol class="mt-4 divide-y divide-[var(--course-line)]">
              <li v-for="(state, index) in loopStates" :key="state[0]" :class="['flex items-center gap-3 py-3 text-sm', denied && index === 2 ? 'font-semibold text-rose-700 dark:text-rose-300' : labStep > index ? 'text-emerald-700 dark:text-emerald-400' : labStep === index ? 'font-semibold text-[var(--course-ink)]' : 'text-[var(--course-muted)]']">
                <CircleCheck v-if="labStep > index && !denied" :size="16" /><X v-else-if="denied && index === 2" :size="16" /><ArrowRight v-else-if="labStep === index" :size="16" /><span v-else class="size-4 rounded-full border border-current" />
                {{ denied && index === 2 ? '拒绝读取，循环停止' : state[0] }}
              </li>
            </ol>
            <div class="mt-4 flex flex-wrap gap-2"><el-button v-if="!denied && labStep < 5" type="primary" @click="labStep++"><Play :size="15" />{{ labStep === 2 ? '允许读取' : '继续' }}</el-button><el-button v-if="!denied && labStep === 2" @click="denied = true">拒绝</el-button><el-button text @click="resetLab"><RotateCcw :size="15" />重置</el-button></div>
          </div>
          <JsonViewer :value="denied ? { decision: 'denied', read: false, requests: 1 } : loopStates[labStep][1]" :label="denied ? '本地程序' : '模拟记录'" :note="denied ? '本地终止 · 无文件读取' : loopStates[labStep][2]" />
        </section>
        <footer class="mt-9 flex flex-wrap items-center justify-between gap-y-2 border-t border-[var(--course-line)] pt-5 text-sm">
          <el-button v-if="currentChapter > 1" text @click="previousChapter"><ArrowLeft :size="16" />{{ String(currentChapter - 1).padStart(2, '0') }} {{ lessons[currentChapter - 2].short }}</el-button>
          <span v-else />
          <el-button v-if="currentChapter < 32" text type="primary" @click="nextChapter">{{ String(currentChapter + 1).padStart(2, '0') }} {{ lessons[currentChapter].short }}<ArrowRight :size="16" /></el-button>
          <el-button v-else text type="primary" @click="openChapter(1)">回到首次调研 <ArrowRight :size="16" /></el-button>
        </footer>
      </div>
    </main>
    </div>
  </div>
</template>
