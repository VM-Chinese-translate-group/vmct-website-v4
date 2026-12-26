<template>
  <div
    class="grid min-w-0 [transition:grid-template-rows_240ms_ease,opacity_200ms_ease] motion-reduce:transition-none"
    :class="open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
    :inert="!open"
  >
    <div class="min-h-0 min-w-0 overflow-hidden">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ open: boolean }>()
</script>
