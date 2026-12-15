<template>
  <span
    :id="id"
    class="feedback-widget-bubble"
    :class="visible ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-1 opacity-0'"
    role="tooltip"
    aria-live="polite"
    :aria-hidden="!visible"
  >
    {{ text }}
  </span>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    id?: string
    text: string
    visible: boolean
  }>(),
  {
    id: 'translation-feedback-widget-bubble',
  },
)
</script>

<style scoped>
.feedback-widget-bubble::after {
  position: absolute;
  right: 1.75rem;
  top: 100%;
  box-sizing: border-box;
  width: 0.85rem;
  height: 0.85rem;
  border-right: 2px solid var(--text-dark);
  border-bottom: 2px solid var(--text-dark);
  background: var(--bg-white);
  content: '';
  transform: translateY(-50%) rotate(45deg);
}
</style>
