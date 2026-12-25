import rawLessons from './lessons.json'

export type Lesson = {
  num: string
  title: string
  topic: string
  lab: string
  short: string
  q: string
  answers: string[]
  key: number
  why: string
  task: string
  pass: string[]
}

export const lessons = rawLessons as Lesson[]

export const lessonGroups = [
  { start: 1, end: 1, title: '手工调研', section: '基础篇', color: '#3b82f6' },
  { start: 2, end: 8, title: '让 AI 帮忙读材料', section: '基础篇', color: '#10b981' },
  { start: 9, end: 11, title: '亲手充当工具', section: '基础篇', color: '#8b5cf6' },
  { start: 12, end: 18, title: 'Pi 风格 Agent Core', section: '基础篇', color: '#f59e0b' },
  { start: 19, end: 24, title: 'DSH 插件与半自动调研', section: '进阶篇', color: '#ef4444' },
  { start: 25, end: 32, title: '独立调研与交付', section: '进阶篇', color: '#06b6d4' },
]

export const labChapters = new Set([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
export const optionalChapters = new Set([26, 27, 28, 29, 30])

export const assignment = '阅读当前项目的 README.md 和 docs/design/course-design.md，了解这门课面向谁、希望读者最终能做什么。上网调研同样教人从大模型 API 构建 Agent 的开源项目，比较它们的教学路线、优势和不足。结合本项目的定位，提出具体的课程改进建议，附上可核实的来源，把报告保存到 docs/research.md。'
