<script setup lang="ts">
defineProps<{ activeLines?: readonly number[] }>()

const source = `const messages = [userMessage]
while (true) {
  const reply = await askModel(messages)
  messages.push(reply)
  if (!reply.tool_calls?.length) break
  for (const call of reply.tool_calls) {
    const msg = await runWithApproval(call)
    messages.push(msg)
  }
}`

const lines = source.split('\n').map(line =>
  line.split(/(\b(?:const|while|await|if|break|for|of|true|askModel|push|runWithApproval)\b)/).map((text, index) => ({
    text,
    kind: index % 2 === 0 ? '' : text === 'true' ? 'literal' : ['askModel', 'push', 'runWithApproval'].includes(text) ? 'fn' : 'keyword',
  })),
)
</script>

<template>
  <div class="loop-code" :class="{ walkthrough: activeLines }">
    <div class="flex h-10 items-center gap-2 px-4 text-xs">
      <div v-if="!activeLines" class="mr-2 flex gap-1.5" aria-hidden="true">
        <i class="size-2.5 rounded-full bg-[#ff9fb7]" />
        <i class="size-2.5 rounded-full bg-[#ffd86a]" />
        <i class="size-2.5 rounded-full bg-[#75c9e6]" />
      </div>
      <span class="font-mono">loop.mjs</span>
      <span class="ml-auto">简化示例</span>
    </div>
    <pre aria-label="Agent 循环简化代码"><code><span v-for="(line, i) in lines" :key="i" class="code-line" :data-line="i + 1" :class="{ active: activeLines?.includes(i + 1) }"><span v-for="(token, j) in line" :key="j" :class="token.kind">{{ token.text }}</span>{{ i < lines.length - 1 ? '\n' : '' }}</span></code></pre>
  </div>
</template>

<style scoped>
.loop-code {
  --keyword: #cdb5ff;
  --fn: #72d6ff;
  --literal: #ffc783;
  color: #b1c8d8;
  background: #101d29;
}
.loop-code pre {
  margin: 0;
  border-top: 1px solid #ffffff20;
  padding-block: .85rem 1rem;
  color: #e3edf2;
  font-size: .875rem;
  line-height: 1.58;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.code-line {
  display: block;
  padding-inline: 1.375rem;
}
.keyword { color: var(--keyword); }
.fn { color: var(--fn); }
.literal { color: var(--literal); }
.walkthrough {
  --keyword: #7c4499;
  --fn: #096e96;
  --literal: #964612;
  background: var(--course-paper);
  color: var(--course-muted);
}
.dark .walkthrough {
  --keyword: #cdb5ff;
  --fn: #72d6ff;
  --literal: #ffc783;
}
.walkthrough pre {
  border-color: var(--course-line);
  color: var(--course-ink);
  line-height: 1.95;
  padding-block: .75rem;
}
.walkthrough .code-line { position: relative; padding-inline: 3.25rem .75rem; }
.walkthrough .code-line::before {
  position: absolute;
  left: 0;
  width: 2.5rem;
  padding-right: .25rem;
  content: attr(data-line);
  color: var(--course-muted);
  font-size: .8em;
  line-height: 2.44;
  text-align: right;
}
.active {
  background: var(--course-wash);
  font-weight: 600;
}
@media (max-width: 1023px) {
  .loop-code pre { font-size: clamp(.72rem, 2.5vw, .85rem); }
  .code-line { padding-inline: .875rem; }
  .walkthrough .code-line { padding-inline: 2rem .5rem; }
  .walkthrough .code-line::before { width: 1.5rem; }
}
</style>
