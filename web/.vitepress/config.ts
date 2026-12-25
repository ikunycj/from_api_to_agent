import { defineConfig } from 'vitepress'
import tailwindcss from '@tailwindcss/vite'

const base = (process.env.VITEPRESS_BASE || '/').replace(/\/?$/, '/')

export default defineConfig({
  title: 'From API to Agent',
  description: '从原始 HTTP 请求逐步写出 Agent',
  lang: 'zh-CN',
  appearance: true,
  base,
  cleanUrls: true,
  head: [['link', { rel: 'icon', href: `${base}favicon.svg`, type: 'image/svg+xml' }]],
  vite: {
    plugins: [tailwindcss() as any],
    server: { fs: { allow: ['..'] } },
  },
  themeConfig: {
    outline: false,
    sidebar: [],
    nav: [],
    socialLinks: [],
  },
})
