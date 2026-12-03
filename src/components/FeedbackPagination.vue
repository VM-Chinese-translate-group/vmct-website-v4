<template>
  <nav
    v-if="pageCount > 1"
    class="flex flex-wrap items-center justify-center gap-2 lt-sm:gap-1.5"
    :aria-label="$t('translationFeedback.pagination')"
  >
    <button
      class="feedback-page-button feedback-flat-control"
      type="button"
      :disabled="disabled || currentPage <= 1"
      :aria-label="$t('translationFeedback.previousPage')"
      @click="$emit('change', currentPage - 1)"
    >
      <Icon class="size-5" icon="lucide:chevron-left" aria-hidden="true" />
    </button>
    <template v-for="(page, index) in pages" :key="page">
      <span v-if="index > 0 && page > pages[index - 1]! + 1" class="px-1" aria-hidden="true">
        …
      </span>
      <button
        class="feedback-page-button feedback-flat-control"
        type="button"
        :disabled="disabled"
        :aria-current="currentPage === page ? 'page' : undefined"
        :aria-label="$t('translationFeedback.page', { page })"
        @click="$emit('change', page)"
      >
        {{ page }}
      </button>
    </template>
    <button
      class="feedback-page-button feedback-flat-control"
      type="button"
      :disabled="disabled || currentPage >= pageCount"
      :aria-label="$t('translationFeedback.nextPage')"
      @click="$emit('change', currentPage + 1)"
    >
      <Icon class="size-5" icon="lucide:chevron-right" aria-hidden="true" />
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/icons'

const props = defineProps<{
  currentPage: number
  pageCount: number
  disabled?: boolean
}>()
defineEmits<{ change: [page: number] }>()

const pages = computed(() => {
  if (props.pageCount <= 7) return Array.from({ length: props.pageCount }, (_, i) => i + 1)
  const first = Math.min(Math.max(2, props.currentPage - 2), props.pageCount - 5)
  return [1, ...Array.from({ length: 5 }, (_, i) => first + i), props.pageCount]
})
</script>

<style scoped>
.feedback-page-button {
  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  height: 44px;
  border: 1px solid var(--switcher-border);
  border-radius: 10px;
  padding: 0 10px;
  background: var(--bg-white);
  color: var(--text-2);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease;
}

.feedback-page-button:hover:not(:disabled):not([aria-current='page']) {
  border-color: var(--info-1);
  background: var(--info-soft);
  color: var(--info-1);
}

.feedback-page-button[aria-current='page'] {
  border-color: var(--btn-primary-bg);
  background: var(--btn-primary-bg);
  color: white;
}

.feedback-page-button:focus-visible {
  outline: 2px solid var(--info-1);
  outline-offset: 3px;
}

.feedback-page-button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

@media (prefers-reduced-motion: reduce) {
  .feedback-page-button {
    transition: none;
  }
}
</style>
