<template>
  <BaseDialog
    :open="open"
    :title="batch ? `发布 ${pageCount} 个更改` : '发布前检查'"
    :description="`确认后会发布${batch ? '所选草稿' : '当前草稿'}，网站将在下次访问时显示新版内容。`"
    :close-label="$t('downloadModal.close')"
    width="34rem"
    as="form"
    @close="$emit('close')"
    @submit.prevent="confirm"
  >
    <div
      v-if="errors.length"
      class="my-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
    >
      <strong>需要处理</strong>
      <ul class="mb-0 pl-5">
        <li v-for="issue in errors" :key="issue.field + issue.message">{{ issue.message }}</li>
      </ul>
    </div>
    <div
      v-if="warnings.length"
      class="my-3 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200"
    >
      <strong>建议确认</strong>
      <ul class="mb-0 pl-5">
        <li v-for="issue in warnings" :key="issue.field + issue.message">{{ issue.message }}</li>
      </ul>
    </div>
    <label class="cms-label mt-4">
      发布说明（可选）
      <textarea
        v-model="message"
        class="cms-field"
        rows="2"
        placeholder="例如：更新 1.21.1 下载链接"
      />
    </label>
    <template #footer="{ close }">
      <div class="flex justify-end gap-2">
        <button type="button" class="cms-button" @click="close">
          {{ $t('downloadModal.cancel') }}
        </button>
        <button type="submit" class="cms-primary-button" :disabled="busy || errors.length > 0">
          {{ busy ? '发布中…' : batch ? `确认发布 ${pageCount} 项` : '确认发布' }}
        </button>
      </div>
    </template>
  </BaseDialog>
</template>
<script setup lang="ts">
import { whenever } from '@vueuse/core'
import { ref } from 'vue'
import BaseDialog from '@/components/BaseDialog.vue'
import type { ValidationIssue } from './types'
const props = withDefaults(
  defineProps<{
    open: boolean
    busy: boolean
    errors: ValidationIssue[]
    warnings: ValidationIssue[]
    pageCount?: number
    batch?: boolean
  }>(),
  { pageCount: 1, batch: false },
)
const emit = defineEmits<{ close: []; confirm: [message: string] }>()
const message = ref('')

whenever(
  () => props.open,
  () => {
    message.value = ''
  },
)

function confirm() {
  if (!props.busy && !props.errors.length) emit('confirm', message.value)
}
</script>
