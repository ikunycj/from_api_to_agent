<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ArrowLeft, ArrowRight, BookOpen, CircleAlert, CircleCheck, ClipboardCheck, FileText,
  FlaskConical, PanelLeft, Play, RotateCcw, SquareTerminal, Terminal, X, ListChecks,
} from '@lucide/vue'
import JsonViewer from './JsonViewer.vue'
import { assignment, labChapters, lessonGroups, lessons, optionalChapters } from '../data/lessons'
import { useProgress } from '../composables/useProgress'

const { answered, checked, get, setAnswer, setCheck, setIds, reset } = useProgress(lessons)
const currentChapter = ref(11)
const activeTab = ref<'learn' | 'lab' | 'quiz' | 'local'>('lab')
const mobileNav = ref(false)
const collapsed = ref<number[]>([])
const labStep = ref(0)
const denied = ref(false)
const historyVisible = ref([true, true])
const toolIds = ref(['', ''])
const toolCheck = ref<boolean | null>(null)

const lesson = computed(() => lessons[currentChapter.value - 1])
const current = computed(() => get(currentChapter.value))
const group = computed(() => lessonGroups.find((item) => currentChapter.value >= item.start && currentChapter.value <= item.end)!)
const chapterState = computed(() => current.value)
const isLab = computed(() => labChapters.has(currentChapter.value))
const quizAnswer = computed(() => chapterState.value.answer)
const completedChecklist = computed(() => lesson.value.pass.filter((_, index) => chapterState.value.checks[index]).length)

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
const request11 = computed(() => ({ messages: [
  { role: 'user', content: '请各摘录一句介绍本课调研任务的原文。' }, assistantMessage,
  ...files.map((file, index) => toolIds.value[index] ? { role: 'tool', tool_call_id: toolIds.value[index], content: file.text } : null).filter(Boolean),
]}))
const loopStates = [
  ['发出问题', { messages: [{ role: 'user', content: '根据 README.md，第一章要做什么？' }] }, '第一轮请求 · 仅展示 messages'],
  ['模型提出读取', { message: { ...assistantMessage, tool_calls: [assistantMessage.tool_calls[0]] }, finish_reason: 'tool_calls' }, '第一轮响应 · choices[0]'],
  ['确认读取 README.md', { name: 'read_file', path: 'README.md', allowed: ['README.md', 'docs/design/course-design.md'] }, '本地校验 · 等待本次授权'],
  ['程序读取并配对', { role: 'tool', tool_call_id: 'call_A', content: files[0].text }, '本地结果 · 尚未发送给模型'],
  ['追加结果，再次请求', { messages: [{ role: 'user', content: '根据 README.md，第一章要做什么？' }, { ...assistantMessage, tool_calls: [assistantMessage.tool_calls[0]] }, { role: 'tool', tool_call_id: 'call_A', content: files[0].text }] }, '第二轮请求 · 仅展示 messages'],
  ['模型回答，循环停止', { message: { role: 'assistant', content: '第一章要亲手调研，留下报告和操作记录。' }, finish_reason: 'stop' }, '第二轮响应 · choices[0]'],
] as const
function openChapter(chapter: number) {
  currentChapter.value = Math.min(32, Math.max(1, chapter))
  activeTab.value = labChapters.has(currentChapter.value) ? 'lab' : 'learn'
  labStep.value = 0
  denied.value = false
  toolIds.value = [...(get(currentChapter.value).ids || ['', ''])]
  mobileNav.value = false
  window.history.replaceState({}, '', '#' + String(currentChapter.value).padStart(2, '0'))
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
function toggleGroup(start: number) { collapsed.value = collapsed.value.includes(start) ? collapsed.value.filter((item) => item !== start) : [...collapsed.value, start] }
function isCollapsed(start: number) { return collapsed.value.includes(start) }
function selectTab(tab: typeof activeTab.value) { activeTab.value = tab }
function submitAnswer(answer: number) { setAnswer(currentChapter.value, answer) }
function updateCheck(index: number, value: boolean) { setCheck(currentChapter.value, index, value) }
function updateToolId(index: number, value: string) { toolIds.value[index] = value; setIds(currentChapter.value, toolIds.value) }
function checkToolResults() {
  if (!toolIds.value[0] || !toolIds.value[1] || toolIds.value[0] === toolIds.value[1]) {
    toolCheck.value = false
    return
  }
  toolCheck.value = toolIds.value[0] === 'call_B' && toolIds.value[1] === 'call_A'
}
function resetLab() { reset(currentChapter.value); toolIds.value = ['', '']; toolCheck.value = null; labStep.value = 0; denied.value = false; historyVisible.value = [true, true] }
function previousChapter() { openChapter(currentChapter.value - 1) }
function nextChapter() { openChapter(currentChapter.value + 1) }
watch(currentChapter, () => { toolIds.value = [...(get(currentChapter.value).ids || ['', ''])] })
</script>

<template>
  <div class="course-app min-h-screen bg-white text-[var(--course-ink)]">
    <header class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--course-line)] bg-white px-4 md:px-7">
      <div class="flex items-center gap-3"><el-button class="md:hidden" text :aria-label="mobileNav ? '关闭课程目录' : '打开课程目录'" @click="mobileNav = !mobileNav"><PanelLeft :size="18" /></el-button><div class="flex items-center gap-2 text-lg font-bold tracking-tight"><SquareTerminal :size="26" class="text-[var(--c-brand)]" /><span>From API to Agent</span></div></div>
      <div class="flex items-center gap-3 text-xs text-[var(--course-muted)] md:gap-6"><span class="inline-flex items-center gap-1"><CircleCheck :size="15" />答对 <b class="text-sm text-[var(--course-ink)]">{{ answered }}/32</b></span><span class="inline-flex items-center gap-1"><ClipboardCheck :size="15" />自查 <b class="text-sm text-[var(--course-ink)]">{{ checked }}/32</b></span></div>
    </header>
    <div v-if="mobileNav" class="fixed inset-0 z-20 bg-black/30 md:hidden" @click="mobileNav = false" />
    <aside :class="['fixed bottom-0 left-0 top-16 z-30 w-64 overflow-y-auto border-r border-[var(--course-line)] bg-[var(--course-soft)] px-4 py-5 transition-transform md:translate-x-0', mobileNav ? 'translate-x-0' : '-translate-x-full']">
      <div class="mb-3 flex items-center justify-between px-2 font-semibold">课程目录 <span class="text-xs font-normal text-[var(--course-muted)]">32 章</span><el-button class="md:hidden" text @click="mobileNav = false"><X :size="16" /></el-button></div>
      <div v-for="section in lessonGroups" :key="section.start" class="border-t border-[var(--course-line)] py-2"><button class="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm font-semibold hover:bg-white" @click="toggleGroup(section.start)"><span :class="isCollapsed(section.start) ? '' : 'rotate-90'">›</span>{{ section.title }}</button><div v-show="!isCollapsed(section.start)" class="mt-1 space-y-0.5"><button v-for="item in lessons.slice(section.start - 1, section.end)" :key="item.num" :class="['flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm', Number(item.num) === currentChapter ? 'bg-[oklch(.952_.024_23)] font-semibold text-[var(--c-brand)]' : 'hover:bg-white']" @click="openChapter(Number(item.num))"><span class="w-5 font-mono text-xs">{{ item.num }}</span><span class="min-w-0 flex-1 truncate">{{ item.short }}</span><FlaskConical v-if="labChapters.has(Number(item.num))" :size="15" /><CircleCheck v-else-if="get(Number(item.num)).answer === item.key" :size="15" class="text-emerald-600" /></button></div></div>
    </aside>
    <main class="ml-0 min-h-[calc(100vh-4rem)] px-5 py-7 md:ml-64 md:px-12 lg:px-16"><div class="mx-auto max-w-[1180px]">
      <div class="mb-4 flex items-center gap-2 text-xs text-[var(--course-muted)]"><span>{{ group.section }}</span><span>›</span><span>{{ group.title }}</span><span>›</span><b class="text-[var(--c-brand)]">第 {{ lesson.num }} 章{{ optionalChapters.has(currentChapter) ? ' · 选做' : '' }}</b><div class="ml-auto hidden gap-2 md:flex"><el-button text :disabled="currentChapter === 1" @click="previousChapter"><ArrowLeft :size="16" /></el-button><el-button text :disabled="currentChapter === 32" @click="nextChapter"><ArrowRight :size="16" /></el-button></div></div>
      <h1 class="text-2xl font-bold leading-tight tracking-tight md:text-3xl">{{ lesson.title }}</h1><p class="mt-2 text-[15px] text-[var(--course-muted)]">{{ lesson.topic }}</p>
      <el-tabs :model-value="activeTab" class="mt-5" @tab-change="selectTab($event as typeof activeTab)"><el-tab-pane name="learn"><template #label><span class="inline-flex items-center gap-2"><BookOpen :size="16" />讲解</span></template></el-tab-pane><el-tab-pane v-if="isLab" name="lab"><template #label><span class="inline-flex items-center gap-2"><FlaskConical :size="16" />互动实验</span></template></el-tab-pane><el-tab-pane name="quiz"><template #label><span class="inline-flex items-center gap-2"><CircleAlert :size="16" />随堂题</span></template></el-tab-pane><el-tab-pane name="local"><template #label><span class="inline-flex items-center gap-2"><Terminal :size="16" />课后验收</span></template></el-tab-pane></el-tabs>
      <section v-if="activeTab === 'learn'" class="max-w-3xl py-3"><h2 class="text-xl font-semibold">这次要解决什么？</h2><p class="mt-3 leading-8">{{ lesson.q }}</p><h3 class="mt-7 text-base font-semibold">动手观察</h3><p class="mt-2 leading-8 text-[var(--course-muted)]">{{ lesson.lab }}。</p><h3 class="mt-7 text-base font-semibold">判断依据</h3><p class="mt-2 leading-8 text-[var(--course-muted)]">{{ lesson.why }}</p><template v-if="currentChapter === 1 || currentChapter === 32"><h3 class="mt-7 text-base font-semibold">调研任务</h3><p class="mt-2 leading-8 text-[var(--course-muted)]">{{ assignment }}</p></template><el-button type="primary" class="mt-6" @click="selectTab(isLab ? 'lab' : 'quiz')">{{ isLab ? '开始实验' : '试做随堂题' }} <ArrowRight :size="16" /></el-button></section>
      <section v-else-if="activeTab === 'quiz'" class="max-w-3xl py-3"><h2 class="text-lg font-semibold leading-8">{{ lesson.q }}</h2><p class="mt-2 text-sm text-[var(--course-muted)]">选择一个最有依据的判断。</p><div class="mt-4 space-y-2"><button v-for="(answer, index) in lesson.answers" :key="answer" :class="['flex w-full items-start gap-3 rounded-md border px-4 py-3 text-left leading-7 transition-colors', quizAnswer === index ? (quizAnswer === lesson.key ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-[var(--c-brand)] bg-[oklch(.952_.024_23)] text-[var(--c-brand)]') : 'border-[var(--course-line)] hover:bg-[var(--course-soft)]']" @click="submitAnswer(index)"><b class="font-mono text-[var(--course-muted)]">{{ String.fromCharCode(65 + index) }}</b><span>{{ answer }}</span></button></div><el-alert v-if="quizAnswer !== undefined" :type="quizAnswer === lesson.key ? 'success' : 'warning'" :closable="false" class="mt-4"><template #title>{{ quizAnswer === lesson.key ? '回答正确。' : '再想一想。' }}{{ lesson.why }}</template></el-alert><el-button class="mt-5" @click="selectTab('local')">查看课后任务 <ArrowRight :size="16" /></el-button></section>
      <section v-else-if="activeTab === 'local'" class="max-w-3xl py-3"><h2 class="text-xl font-semibold">{{ currentChapter === 1 ? '手工调研' : currentChapter === 32 ? '独立交付' : '本机实作' }}</h2><p class="mt-3 leading-8">{{ lesson.task }}</p><div class="mt-7 flex items-center justify-between"><h3 class="text-base font-semibold">验收清单</h3><span class="text-sm text-[var(--course-muted)]">{{ completedChecklist }} / {{ lesson.pass.length }} 项已自查</span></div><div class="mt-2 divide-y divide-[var(--course-line)]"><label v-for="(item, index) in lesson.pass" :key="item" class="flex cursor-pointer items-start gap-3 py-4 leading-7"><el-checkbox :model-value="!!chapterState.checks[index]" @change="updateCheck(index, $event as boolean)" /><span :class="chapterState.checks[index] ? 'text-emerald-700' : ''">{{ item }}</span></label></div><p class="mt-4 text-sm text-[var(--course-muted)]">本机自查由你确认，网页不会访问你的文件或运行你的代码。</p><el-button class="mt-4" @click="selectTab('quiz')">回看随堂题 <ArrowRight :size="16" /></el-button></section>
      <section v-else-if="activeTab === 'lab' && currentChapter === 3" class="grid gap-6 py-3 lg:grid-cols-[1.05fr_1fr]"><div><h2 class="text-xl font-semibold">删掉介绍，答案还在吗？</h2><p class="mt-2 text-sm leading-7 text-[var(--course-muted)]">最后一句追问保持不变。试试只保留助手的回复，再把两条历史消息都删掉。</p><div class="mt-5 space-y-1"><label v-for="(message, index) in historyMessages" :key="index" class="flex items-start gap-3 border-b border-[var(--course-line)] py-3"><el-checkbox v-model="historyVisible[index]" /><span><b>{{ message.role }}</b><br>{{ message.content }}</span></label></div><p class="mt-5 text-sm">本轮追问　这门课从哪里开始？</p><el-alert :type="historyVisible.some(Boolean) ? 'warning' : 'success'" :closable="false" class="mt-4"><template #title>{{ historyVisible.some(Boolean) ? '仍有线索。历史消息里提到了 HTTP 请求。' : '当前请求只剩问题。即使模型恰好猜对，也不能据此证明它保留了上一轮。' }}</template></el-alert></div><JsonViewer :value="requestHistory" label="messages" note="请求片段 · 修改复选框后实时更新" /></section>
      <section v-else-if="activeTab === 'lab' && currentChapter === 11" class="grid gap-6 py-3 lg:grid-cols-[1.05fr_1fr]"><div><h2 class="text-xl font-semibold">把两段原文还给对应的调用</h2><p class="mt-2 text-sm leading-7 text-[var(--course-muted)]">模型先请求 README，再请求设计稿。你先读完了设计稿，该怎样回传两段原文？</p><h3 class="mt-5 text-base font-semibold">模型请求读取</h3><div class="mt-2 divide-y divide-[var(--course-line)]"><div v-for="file in files" :key="file.id" class="flex items-center gap-3 py-3 font-mono text-sm"><FileText :size="17" class="text-[var(--c-brand)]" /><span>{{ file.path }}</span><b class="ml-auto text-[var(--c-brand)]">{{ file.id }}</b></div></div><h3 class="mt-6 text-base font-semibold">你拿到的原文</h3><div class="mt-2 space-y-3"><div v-for="(file, index) in [files[1], files[0]]" :key="file.id" class="lab-result-row"><span>{{ file.text }}</span><el-select :model-value="toolIds[index]" placeholder="选择 ID" class="w-28" @change="updateToolId(index, $event)"><el-option label="call_A" value="call_A" /><el-option label="call_B" value="call_B" /></el-select></div></div><el-alert v-if="toolCheck !== null" :type="toolCheck ? 'success' : 'warning'" :closable="false" class="mt-5"><template #title>{{ toolCheck ? '两条结果都能按 ID 追溯到正确文件。' : '配对不正确。检查每一条工具结果对应的 tool_call_id。' }}</template></el-alert><div class="mt-5 flex flex-wrap gap-2"><el-button type="primary" :disabled="!(toolIds[0] && toolIds[1])" @click="checkToolResults"><ListChecks :size="16" />检查配对</el-button><el-button text @click="resetLab"><RotateCcw :size="16" />重置</el-button></div></div><JsonViewer :value="request11" label="messages" note="工具结果必须通过 tool_call_id 与助手调用配对" /></section>
      <section v-else-if="activeTab === 'lab' && currentChapter === 12" class="grid gap-6 py-3 lg:grid-cols-[1.05fr_1fr]"><div><h2 class="text-xl font-semibold">把上一章的操作写成循环</h2><p class="mt-2 text-sm leading-7 text-[var(--course-muted)]">程序准备代你读取 README.md。哪一步需要你决定？哪一步模型才拿到原文？</p><ol class="mt-5 space-y-0"><li v-for="(state, index) in loopStates" :key="state[0]" :class="['flex items-center gap-3 border-b border-[var(--course-line)] py-3 text-sm', denied && index === 2 ? 'font-semibold text-[var(--c-brand)]' : labStep > index ? 'text-emerald-700' : labStep === index ? 'font-semibold text-[var(--c-brand)]' : 'text-[var(--course-muted)]']"><CircleCheck v-if="labStep > index && !denied" :size="17" /><X v-else-if="denied && index === 2" :size="17" /><ArrowRight v-else-if="labStep === index" :size="17" /><span v-else class="h-4 w-4 rounded-full border border-current" />{{ denied && index === 2 ? '拒绝读取，循环停止' : state[0] }}</li></ol><div class="mt-5 flex flex-wrap gap-2"><el-button v-if="!denied && labStep < 5" type="primary" @click="labStep++"><Play :size="16" />{{ labStep === 2 ? '允许读取' : '继续' }}</el-button><el-button v-if="!denied && labStep === 2" @click="denied = true">拒绝</el-button><el-button text @click="resetLab"><RotateCcw :size="16" />重置</el-button></div></div><JsonViewer :value="denied ? { decision: 'denied', read: false, requests: 1 } : loopStates[labStep][1]" :label="denied ? '本地程序' : '模拟记录'" :note="denied ? '本地终止 · 无文件读取' : loopStates[labStep][2]" /></section>
      <footer class="mt-10 flex items-center justify-between border-t border-[var(--course-line)] pt-5 text-sm"><el-button v-if="currentChapter > 1" text @click="previousChapter"><ArrowLeft :size="16" />{{ String(currentChapter - 1).padStart(2, '0') }} {{ lessons[currentChapter - 2].short }}</el-button><span v-else /><el-button v-if="currentChapter < 32" text type="primary" @click="nextChapter">{{ String(currentChapter + 1).padStart(2, '0') }} {{ lessons[currentChapter].short }}<ArrowRight :size="16" /></el-button><el-button v-else text type="primary" @click="openChapter(1)">回到首次调研 <ArrowRight :size="16" /></el-button></footer>
    </div></main>
  </div>
</template>
