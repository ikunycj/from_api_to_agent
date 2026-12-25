import { computed, onMounted, reactive, readonly } from 'vue'
import type { Lesson } from '../data/lessons'

type LessonState = { answer?: number; checks: boolean[]; ids?: string[] }
type ProgressState = Record<number, LessonState>

const storageKey = 'from-api-to-agent.progress.v1'
const state = reactive<ProgressState>({})
let loaded = false

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}') as ProgressState
    Object.entries(saved).forEach(([key, value]) => { state[Number(key)] = value })
  } catch {
    // A corrupted local record should not prevent the course from opening.
  }
}

function save() {
  if (typeof window !== 'undefined') localStorage.setItem(storageKey, JSON.stringify(state))
}

export function useProgress(lessons: Lesson[]) {
  // Load browser progress after mount so SSR markup matches the first client render.
  onMounted(load)
  const ensure = (chapter: number) => (state[chapter] ||= { checks: [] })
  const answered = computed(() => lessons.filter((lesson) => state[Number(lesson.num)]?.answer === lesson.key).length)
  const checked = computed(() => lessons.filter((lesson) => {
    const current = state[Number(lesson.num)]
    return !!current && lesson.pass.every((_, index) => current.checks[index])
  }).length)
  const get = (chapter: number) => ensure(chapter)
  const setAnswer = (chapter: number, answer: number) => { ensure(chapter).answer = answer; save() }
  const setCheck = (chapter: number, index: number, value: boolean) => { ensure(chapter).checks[index] = value; save() }
  const setIds = (chapter: number, ids: string[]) => { ensure(chapter).ids = ids; save() }
  const reset = (chapter: number) => { state[chapter] = { checks: [] }; save() }
  return { state: readonly(state), answered, checked, get, setAnswer, setCheck, setIds, reset }
}
