<template>
  <div
    class="entry-announcement-content text-[var(--text-1)] text-left text-[0.96rem] leading-[1.7] [overflow-wrap:anywhere] [&_img]:max-w-full [&_p]:m-[0_0_0.85em] [&_h3]:m-[1.15em_0_0.35em] [&_h3]:text-[var(--nav-primary)] [&_h3]:text-[1rem] [&_a]:text-[var(--nav-primary)] [&_p:last-child]:mb-0"
    v-html="html"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import MarkdownIt from 'markdown-it'

const props = defineProps<{ body: string }>()
const markdown = new MarkdownIt({ html: false, linkify: true, breaks: true })
const html = computed(() => markdown.render(props.body))
</script>
