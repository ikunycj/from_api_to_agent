<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ value: unknown; note?: string; label?: string }>()
const json = computed(() => JSON.stringify(props.value, null, 2))
</script>

<template>
  <section class="min-w-0 overflow-hidden rounded-lg bg-[oklch(.235_.014_255)] text-[oklch(.965_.002_250)] shadow-sm">
    <header class="flex min-h-12 items-center gap-3 border-b border-white/10 bg-white/5 px-4 text-xs text-white/75">
      <span class="font-mono text-white/60">{ }</span>
      <strong class="font-medium text-white">{{ label || '模拟 JSON' }}</strong>
      <span class="ml-auto text-white/55">JSON</span>
    </header>
    <pre class="max-h-[430px] min-h-[200px] overflow-auto whitespace-pre-wrap p-4 font-mono text-xs leading-6 [overflow-wrap:anywhere] text-white/90"><code>{{ json }}</code></pre>
    <footer v-if="note" class="border-t border-white/10 px-4 py-2 text-xs text-white/65">{{ note }}</footer>
  </section>
</template>
