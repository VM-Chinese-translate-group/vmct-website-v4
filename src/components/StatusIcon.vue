<script setup lang="ts">
import { Icon } from '@/icons'

defineProps<{ status: 'success' | 'error' }>()
</script>

<template>
  <span
    class="grid place-items-center size-18 rounded-full [animation:status-pop_320ms_cubic-bezier(0.2,_0.8,_0.2,_1)_both] motion-reduce:[animation:none]"
    :class="
      status === 'success'
        ? '[background:var(--tip-soft)] text-[var(--tip-1)]'
        : '[background:var(--danger-soft)] text-[var(--danger-1)]'
    "
    aria-hidden="true"
  >
    <Icon
      :icon="status === 'success' ? 'lucide:check' : 'lucide:x'"
      class="size-9 motion-reduce:[&_path]:[animation:none] motion-reduce:[&_path]:[stroke-dashoffset:0]"
      :class="
        status === 'success'
          ? '[&_path]:[stroke-dasharray:24] [&_path]:[stroke-dashoffset:-24] [&_path]:[animation:status-draw_260ms_ease-out_120ms_forwards]'
          : '[&_path]:[stroke-dasharray:16] [&_path]:[stroke-dashoffset:16] [&_path]:[animation:status-draw_180ms_ease-out_120ms_forwards]'
      "
    />
  </span>
</template>
