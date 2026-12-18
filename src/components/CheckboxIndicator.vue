<template>
  <span
    class="grid box-border size-[18px] flex-none place-items-center rounded border border-solid [input:focus-visible_+_&]:[outline:2px_solid_var(--info-1)] [input:focus-visible_+_&]:outline-offset-2 [input:disabled_+_&]:opacity-50"
    :class="
      checked
        ? 'border-[var(--info-1)] [background:var(--info-1)] text-[var(--bg-white)]'
        : 'border-[var(--text-2)]'
    "
    aria-hidden="true"
  >
    <Icon v-if="checked" class="size-3.5" icon="lucide:check" />
  </span>
</template>

<script setup lang="ts">
import { Icon } from '@/icons'

defineProps<{ checked: boolean }>()
</script>
