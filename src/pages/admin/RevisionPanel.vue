<template>
  <BaseDialog
    :open="open"
    title="版本历史"
    description="恢复只会生成草稿，不会自动发布。"
    :close-label="$t('downloadModal.close')"
    width="42rem"
    placement="end"
    @close="$emit('close')"
  >
    <p v-if="loading" class="text-sm text-[var(--text-muted)]">正在读取历史…</p>
    <p v-else-if="listError" class="text-sm text-[var(--danger-1)]" role="alert">
      无法读取版本历史。
    </p>
    <p
      v-else-if="!revisions.length"
      class="rounded-xl bg-[var(--bg-soft)] p-4 text-sm text-[var(--text-muted)]"
    >
      这个页面还没有发布记录。
    </p>
    <div class="grid gap-2">
      <article
        v-for="item in revisions"
        :key="item.revision"
        class="rounded-xl border border-[var(--switcher-border)] bg-[var(--bg-soft)] p-3"
      >
        <button
          type="button"
          class="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left text-[var(--text-1)]"
          :aria-expanded="selected?.revision === item.revision"
          @click="load(item.revision)"
        >
          <strong>版本 {{ item.revision }}</strong>
          <span class="text-sm text-[var(--text-2)]">{{ formatDate(item.publishedAt) }}</span>
          <span class="ml-auto">{{ selected?.revision === item.revision ? '⌃' : '⌄' }}</span>
        </button>
        <p v-if="item.message" class="mb-0 mt-2 text-sm text-[var(--text-2)]">
          {{ item.message }}
        </p>
        <div
          v-if="selected?.revision === item.revision"
          class="mt-3 grid gap-3 border-t border-[var(--switcher-border)] pt-3"
        >
          <div class="grid grid-cols-2 gap-2 text-xs max-sm:grid-cols-1">
            <span>历史路径：/{{ selected.path }}</span>
            <span>{{ differenceSummary }}</span>
          </div>
          <details>
            <summary class="cursor-pointer text-sm font-600">查看 Frontmatter</summary>
            <pre class="max-h-52 overflow-auto rounded-lg bg-[var(--bg-alt)] p-3 text-xs">{{
              selected.frontmatter
            }}</pre>
          </details>
          <details>
            <summary class="cursor-pointer text-sm font-600">查看 Markdown</summary>
            <pre
              class="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-[var(--bg-alt)] p-3 text-xs"
              >{{ selected.body }}</pre>
          </details>
          <button class="cms-button w-fit" type="button" @click="$emit('restore', item.revision)">
            恢复为当前草稿
          </button>
        </div>
      </article>
    </div>
    <p v-if="revisionError" class="text-sm text-[var(--danger-1)]" role="alert">
      无法读取版本内容。
    </p>
  </BaseDialog>
</template>
<script setup lang="ts">
import { useAsyncState } from '@vueuse/core'
import { computed, watch } from 'vue'
import { parse } from 'yaml'
import BaseDialog from '@/components/BaseDialog.vue'
import {
  getContentRevision,
  listContentRevisions,
  type ContentRevision,
  type ContentRevisionSummary,
} from '@/api/contentAdmin'
const props = defineProps<{
  open: boolean
  pageId: string
  currentFrontmatter: string
  currentBody: string
}>()
defineEmits<{ close: []; restore: [revision: number] }>()
const {
  state: revisions,
  isLoading: loading,
  error: listError,
  executeImmediate: loadRevisions,
} = useAsyncState(
  async (pageId: string): Promise<ContentRevisionSummary[]> =>
    pageId ? (await listContentRevisions(pageId)).revisions : [],
  [],
  { immediate: false },
)
const {
  state: selected,
  error: revisionError,
  executeImmediate: loadRevision,
} = useAsyncState(
  async (pageId: string, revision: number | null): Promise<ContentRevision | null> =>
    revision === null ? null : (await getContentRevision(pageId, revision)).revision,
  null,
  { immediate: false },
)

watch(
  [() => props.open, () => props.pageId],
  ([open, pageId]) => {
    void loadRevision(pageId, null)
    void loadRevisions(open ? pageId : '')
  },
  { immediate: true },
)
function load(revision: number) {
  void loadRevision(props.pageId, selected.value?.revision === revision ? null : revision)
}
const dateFormatter = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })
const formatDate = (value: string) => dateFormatter.format(new Date(value))
const differenceSummary = computed(() => {
  if (!selected.value) return ''
  const historical = (parse(selected.value.frontmatter) || {}) as Record<string, unknown>
  const current = (parse(props.currentFrontmatter) || {}) as Record<string, unknown>
  const keys = new Set([...Object.keys(historical), ...Object.keys(current)])
  const fields = [...keys].filter(
    (key) => JSON.stringify(historical[key]) !== JSON.stringify(current[key]),
  ).length
  const historicalLines = selected.value.body.split('\n'),
    currentLines = props.currentBody.split('\n')
  const lines =
    Math.max(historicalLines.length, currentLines.length) -
    historicalLines.filter((line, index) => line === currentLines[index]).length
  return `与当前草稿相比：${fields} 个字段、${lines} 行正文不同`
})
</script>
