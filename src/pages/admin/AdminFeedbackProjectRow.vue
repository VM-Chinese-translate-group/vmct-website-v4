<template>
  <li class="border-b border-[var(--switcher-border)] last:border-b-0">
    <form :aria-label="String(row.display_name)" @submit.prevent="$emit('save')">
      <fieldset
        :disabled="disabled"
        class="m-0 grid min-w-0 grid-cols-2 items-center gap-3 border-0 px-3 py-3 lg:grid-cols-[var(--project-columns)] lg:gap-4 lg:px-4"
      >
        <label class="col-span-2 cms-label min-w-0 lg:col-span-1">
          <span class="lg:sr-only">项目名称</span>
          <input
            :value="project.display_name"
            class="cms-field font-600"
            maxlength="120"
            required
            @input="update({ display_name: ($event.target as HTMLInputElement).value })"
          />
        </label>
        <div class="cms-label min-w-0">
          <span class="lg:hidden">{{ $t('translationFeedback.categoryLabel') }}</span>
          <SelectMenu
            :ariaLabel="$t('translationFeedback.categoryLabel')"
            :model-value="String(project.category ?? '')"
            :options="categories"
            variant="flat"
            style="--select-width: 100%; --select-menu-min-width: 100%"
            @update:model-value="updateCategory"
          />
        </div>
        <div class="grid min-w-0 gap-1.5">
          <span class="cms-label lg:hidden" aria-hidden="true">
            {{ $t('translationFeedback.filterTypeLabel') }}
          </span>
          <MultiSelectMenu
            :ariaLabel="$t('translationFeedback.filterTypeLabel')"
            :placeholder="$t('translationFeedback.filterTypeLabel')"
            :model-value="selectedSubtypes"
            :options="subtypes[String(project.category)] ?? []"
            @update:model-value="update({ subtypes: $event.join(',') })"
          />
        </div>
        <div class="cms-label min-w-0">
          <span class="lg:hidden">状态</span>
          <SelectMenu
            ariaLabel="状态"
            :model-value="String(project.status ?? '')"
            :options="statuses"
            variant="flat"
            style="--select-width: 100%; --select-menu-min-width: 100%"
            @update:model-value="update({ status: $event })"
          />
        </div>
        <div class="cms-label lg:justify-items-center">
          <span class="lg:sr-only">票数</span>
          <span class="text-base font-700 tabular-nums text-[var(--text-1)]">
            {{ row.vote_count }}
          </span>
        </div>
        <div class="col-span-2 flex flex-wrap items-center gap-2 lg:col-span-1 lg:justify-end">
          <button class="cms-button whitespace-nowrap" type="button" @click="$emit('records')">
            关联记录
          </button>
          <button
            class="cms-icon-button"
            type="button"
            title="项目设置"
            aria-label="项目设置"
            :aria-controls="settingsOpen ? settingsId : undefined"
            :aria-expanded="settingsOpen"
            @click="settingsOpen = !settingsOpen"
          >
            <Icon icon="lucide:wrench" aria-hidden="true" />
          </button>
        </div>

        <div
          v-if="settingsOpen"
          :id="settingsId"
          class="col-span-full grid items-end gap-3 rounded-xl bg-[var(--bg-soft)] p-3 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,14rem)_auto]"
        >
          <label class="cms-label min-w-0">
            封面地址
            <input
              :value="project.cover_url"
              class="cms-field"
              type="url"
              maxlength="2048"
              @input="update({ cover_url: ($event.target as HTMLInputElement).value })"
            />
          </label>
          <div class="cms-label min-w-0">
            <span>封面平台</span>
            <SelectMenu
              ariaLabel="封面平台"
              :model-value="String(project.cover_platform ?? '')"
              :options="platforms"
              variant="flat"
              style="--select-width: 100%"
              @update:model-value="update({ cover_platform: $event })"
            />
          </div>
          <button class="cms-danger-button w-fit" type="button" @click="$emit('remove')">
            删除项目
          </button>
        </div>

        <div v-if="draft || error" class="col-span-full flex flex-wrap items-center gap-2">
          <p v-if="error" class="m-0 text-sm text-[var(--warning-1)]" role="alert">{{ error }}</p>
          <span v-else class="text-sm text-[var(--text-2)]">有未保存的修改</span>
          <div v-if="draft" class="ml-auto flex gap-2">
            <button class="cms-button" type="button" @click="$emit('reset')">
              {{ $t('translationFeedback.cancel') }}
            </button>
            <button class="cms-primary-button" type="submit" :disabled="!selectedSubtypes.length">
              {{ saving ? '保存中…' : '保存' }}
            </button>
          </div>
        </div>
      </fieldset>
    </form>
  </li>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { FeedbackAdminRow } from '@/api/contentAdmin'
import MultiSelectMenu from '@/components/MultiSelectMenu.vue'
import SelectMenu from '@/components/SelectMenu.vue'
import { Icon } from '@/icons'

type Option = { value: string; label: string }
const props = defineProps<{
  row: FeedbackAdminRow
  draft?: FeedbackAdminRow
  categories: Option[]
  statuses: Option[]
  subtypes: Record<string, Option[]>
  platforms: Option[]
  disabled: boolean
  saving: boolean
  error?: string
}>()
const emit = defineEmits<{
  update: [changes: FeedbackAdminRow]
  save: []
  reset: []
  records: []
  remove: []
}>()

const settingsOpen = ref(false)
const settingsId = useId()
const project = computed<FeedbackAdminRow>(() => ({
  ...props.row,
  subtypes: props.row.subtypes || props.row.subtype || '',
  ...props.draft,
}))
const selectedSubtypes = computed(() =>
  String(project.value.subtypes)
    .split(',')
    .map((subtype) => subtype.trim())
    .filter(Boolean),
)

function update(changes: FeedbackAdminRow) {
  if (!props.disabled) emit('update', changes)
}

function updateCategory(category: string) {
  if (category !== project.value.category) update({ category, subtypes: '' })
}
</script>
