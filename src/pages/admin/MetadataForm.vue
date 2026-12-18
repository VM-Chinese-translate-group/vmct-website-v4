<template>
  <section
    class="metadata-compact grid gap-3 rounded-xl border border-[var(--switcher-border)] bg-[var(--bg-alt)] p-4 [--cms-field-bg:var(--bg-soft)] [--select-trigger-bg:var(--cms-field-bg)]"
  >
    <div class="flex items-baseline gap-3">
      <h3 class="m-0 text-base text-[var(--text-1)]">页面元数据</h3>
      <small class="text-[var(--text-muted)] max-sm:hidden">用于标题区、资源列表和搜索结果</small>
    </div>
    <div class="grid grid-cols-4 gap-x-3 gap-y-2.5 max-xl:grid-cols-2 max-md:grid-cols-1">
      <label
        class="cms-label vm-admin-metadata-cms-label max-md:col-span-1"
        :class="pageKind === 'document' ? 'col-span-4 max-xl:col-span-2' : 'col-span-2'"
      >
        标题
        <input
          v-model="model.title"
          class="cms-field vm-admin-metadata-cms-field"
          placeholder="XXX 汉化下载"
        />
      </label>
      <label
        v-if="pageKind !== 'document'"
        class="cms-label vm-admin-metadata-cms-label col-span-2 max-md:col-span-1"
      >
        {{ $t('translationFeedback.originalNameLabel') }}
        <input
          v-model="model.originalName"
          class="cms-field vm-admin-metadata-cms-field"
          placeholder="填写整合包英文原名"
        />
      </label>
      <label
        v-if="pageKind !== 'document'"
        class="cms-label vm-admin-metadata-cms-label col-span-2 max-md:col-span-1"
      >
        封面 / 图标 URL
        <input
          v-model="model.icon"
          class="cms-field vm-admin-metadata-cms-field"
          placeholder="/imgs/... 或 https://..."
        />
      </label>
      <div v-if="pageKind !== 'document'" class="cms-label vm-admin-metadata-cms-label">
        <span>更新日期</span>
        <div class="flex gap-2">
          <label class="relative min-w-0 flex-1 cursor-pointer">
            <span
              class="cms-field vm-admin-metadata-cms-field flex items-center justify-between gap-2"
            >
              <span :class="datePending ? 'text-[var(--text-muted)]' : ''">{{ dateDisplay }}</span>
              <Icon icon="lucide:calendar-days" class="shrink-0 text-[var(--text-muted)]" />
            </span>
            <input
              v-model="calendarDate"
              class="absolute inset-0 size-full cursor-pointer opacity-0"
              type="date"
              aria-label="选择更新日期"
              @click.prevent="openCalendar"
            />
          </label>
          <button
            v-if="!datePending"
            class="cms-button vm-admin-metadata-cms-button shrink-0 px-2.5"
            type="button"
            title="将更新日期设为待定"
            @click="setDatePending"
          >
            待定
          </button>
        </div>
      </div>
      <label v-if="pageKind !== 'document'" class="cms-label vm-admin-metadata-cms-label">
        {{ $t('DownloadCards.status') }}
        <SelectMenu
          v-model="model.statusType"
          :options="statusOptions"
          :ariaLabel="$t('DownloadCards.status')"
          variant="flat"
          class="[--select-width:100%] [--select-menu-min-width:100%]"
        />
      </label>
      <label v-if="pageKind !== 'document'" class="cms-label vm-admin-metadata-cms-label">
        {{ $t('pack.loader') }}
        <SelectMenu
          v-model="model.loader"
          :options="loaderOptions"
          :ariaLabel="$t('pack.loader')"
          variant="flat"
          class="[--select-width:100%] [--select-menu-min-width:100%]"
        />
      </label>
      <label v-if="pageKind !== 'document'" class="cms-label vm-admin-metadata-cms-label">
        {{ $t('pack.minecraftVersion') }}
        <input
          v-model="model.minecraft"
          class="cms-field vm-admin-metadata-cms-field"
          placeholder="例如 1.21.1"
        />
      </label>
      <label v-if="pageKind !== 'document'" class="cms-label vm-admin-metadata-cms-label">
        {{ $t('pack.packVersion') }}
        <input
          v-model="model.pack"
          class="cms-field vm-admin-metadata-cms-field"
          placeholder="例如 2.3.1"
        />
      </label>
    </div>
    <label class="cms-label vm-admin-metadata-cms-label">
      简介
      <textarea
        v-model="model.description"
        class="cms-field vm-admin-metadata-cms-field"
        rows="2"
      />
    </label>
    <div class="flex flex-wrap gap-2">
      <label class="relative cms-check vm-admin-metadata-cms-check">
        <input v-model="model.featured" type="checkbox" class="sr-only" />
        <CheckboxIndicator :checked="model.featured" />
        推荐显示
      </label>
      <label class="relative cms-check vm-admin-metadata-cms-check">
        <input v-model="model.search" type="checkbox" class="sr-only" />
        <CheckboxIndicator :checked="model.search" />
        搜索收录
      </label>
      <label v-if="pageKind === 'document'" class="relative cms-check vm-admin-metadata-cms-check">
        <input v-model="model.sidebar" type="checkbox" class="sr-only" />
        <CheckboxIndicator :checked="model.sidebar" />
        侧栏显示
      </label>
    </div>
    <details
      v-if="pageKind !== 'document'"
      ref="authorsLinksDetails"
      class="group rounded-lg border border-[var(--switcher-border)] bg-[var(--bg-soft)]"
    >
      <summary
        class="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-600 text-[var(--text-2)]"
      >
        <span class="transition-transform group-open:rotate-90">›</span>
        <span>{{ $t('pack.authorsTitle') }} · {{ $t('pack.relatedLinks') }}</span>
        <small class="ml-auto font-normal text-[var(--text-muted)]">
          {{ model.authors.filter(Boolean).length }} 位作者 · {{ model.links.length }} 个链接
        </small>
      </summary>
      <div class="grid gap-3 border-t border-[var(--switcher-border)] p-3">
        <label class="cms-label vm-admin-metadata-cms-label">
          {{ $t('pack.authorsTitle') }}
          <div class="flex flex-wrap gap-2">
            <div
              v-for="(_, index) in model.authors"
              :key="index"
              class="flex min-w-48 flex-1 gap-1"
            >
              <input
                v-model="model.authors[index]"
                class="cms-field vm-admin-metadata-cms-field"
                placeholder="作者名称"
              />
              <button
                class="cms-icon-button [.metadata-compact_&]:min-h-[38px] [.metadata-compact_&]:pt-[0.4rem] [.metadata-compact_&]:pb-[0.4rem]"
                type="button"
                title="删除作者"
                @click="model.authors.splice(index, 1)"
              >
                ×
              </button>
            </div>
            <button
              class="cms-button vm-admin-metadata-cms-button"
              type="button"
              @click="model.authors.push('')"
            >
              ＋ 添加作者
            </button>
          </div>
        </label>
        <div class="grid gap-3 border-t border-[var(--switcher-border)] pt-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <strong>{{ $t('pack.relatedLinks') }}</strong>
            <button
              class="cms-button vm-admin-metadata-cms-button"
              type="button"
              @click="model.links.push(newLink())"
            >
              ＋ 添加链接
            </button>
          </div>
          <div
            v-for="(link, index) in model.links"
            :key="index"
            class="grid grid-cols-[10rem_minmax(10rem,1fr)_minmax(14rem,2fr)_auto] items-end gap-2 rounded-lg border border-[var(--switcher-border)] bg-[var(--bg-alt)] p-2 max-lg:grid-cols-1 max-lg:items-stretch"
          >
            <div class="grid gap-2">
              <SelectMenu
                :model-value="selectedLinkPlatform(link.id)"
                :options="linkOptions"
                ariaLabel="链接平台"
                variant="flat"
                class="[--select-width:100%] [--select-menu-min-width:100%]"
                @update:model-value="updateLinkPlatform(link, $event)"
              />
              <input
                v-if="selectedLinkPlatform(link.id) === '__custom__'"
                v-model="link.id"
                class="cms-field vm-admin-metadata-cms-field"
                placeholder="自定义平台标识"
              />
            </div>
            <div
              v-if="link.id === 'i18n'"
              class="col-span-2 flex min-h-9 items-center rounded-lg border border-[var(--switcher-border)] bg-[var(--bg-alt)] px-3 text-sm text-[var(--text-2)] max-lg:col-span-1"
            >
              {{ $t('pack.links.i18n') }} · 链接由网站自动提供，无需填写。
            </div>
            <label
              v-else-if="link.id === 'paratranz'"
              class="cms-label vm-admin-metadata-cms-label col-span-2 max-lg:col-span-1"
            >
              项目 ID
              <input
                v-model="link.project"
                class="cms-field vm-admin-metadata-cms-field"
                inputmode="numeric"
                placeholder="例如 1234"
              />
            </label>
            <template v-else>
              <label class="cms-label vm-admin-metadata-cms-label">
                显示文字
                <input
                  v-model="link.text"
                  class="cms-field vm-admin-metadata-cms-field"
                  placeholder="一般不需添加"
                />
              </label>
              <label class="cms-label vm-admin-metadata-cms-label">
                链接地址
                <input
                  v-model="link.link"
                  class="cms-field vm-admin-metadata-cms-field"
                  type="url"
                  placeholder="https://..."
                />
              </label>
            </template>
            <button
              class="cms-danger-button [.metadata-compact_&]:min-h-[38px] [.metadata-compact_&]:pt-[0.4rem] [.metadata-compact_&]:pb-[0.4rem]"
              type="button"
              @click="model.links.splice(index, 1)"
            >
              删除
            </button>
          </div>
        </div>
      </div>
    </details>
  </section>
</template>
<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@/icons'
import CheckboxIndicator from '@/components/CheckboxIndicator.vue'
import SelectMenu from '@/components/SelectMenu.vue'
import { getRelatedLinkIcon } from '@/data/relatedLinks'
import type { ContentLink, ContentMetadata } from './types'
import { LINK_OPTIONS, LOADER_OPTIONS, STATUS_OPTIONS } from './contentConfig'
const model = defineModel<ContentMetadata>({ required: true })
const props = defineProps<{ pageKind: 'document' | 'modpack' | 'map'; isNew?: boolean }>()
const { t } = useI18n()
const authorsLinksDetails = useTemplateRef('authorsLinksDetails')

watch(
  () => props.isNew,
  (isNew) => {
    if (isNew) void nextTick(() => authorsLinksDetails.value?.setAttribute('open', ''))
  },
  { immediate: true },
)
const calendarDate = computed({
  get: () => {
    const match = model.value.updateDate.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
    return match ? `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}` : ''
  },
  set: (value) => {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    model.value.updateDate = match ? `${match[1]}-${Number(match[2])}-${Number(match[3])}` : '待定'
  },
})
const datePending = computed(
  () => !model.value.updateDate.trim() || model.value.updateDate.trim() === '待定',
)
const dateDisplay = computed(() => model.value.updateDate.trim() || '待定')
const statusOptions = computed(() =>
  STATUS_OPTIONS.map((option) => ({
    ...option,
    label: option.value ? t(`pack.status.${option.value}`) : '未设置',
  })),
)
const loaderOptions = computed(() =>
  LOADER_OPTIONS.map((option) => ({
    ...option,
    label: option.value ? t(`loader.${option.value}`) : '未设置',
  })),
)
const linkOptions = computed(() =>
  LINK_OPTIONS.map(({ value, label, labelKey }) => ({
    value,
    label: labelKey === undefined ? label : t(labelKey),
    icon: value === '__custom__' ? 'lucide:link' : getRelatedLinkIcon(value),
  })),
)
function selectedLinkPlatform(id: string) {
  return LINK_OPTIONS.some((option) => option.value === id) ? id : '__custom__'
}
function updateLinkPlatform(link: ContentLink, value: string) {
  link.id = value === '__custom__' ? '' : value
  if (link.id === 'i18n') {
    link.text = ''
    link.link = ''
    link.project = ''
  } else if (link.id === 'paratranz') {
    link.text = ''
    link.link = ''
  } else {
    link.project = ''
  }
}

function setDatePending() {
  model.value.updateDate = '待定'
}

function openCalendar(event: MouseEvent) {
  if (event.currentTarget instanceof HTMLInputElement) event.currentTarget.showPicker()
}

function newLink(): ContentLink {
  return { id: 'curseforge', text: '', link: '', icon: '', project: '' }
}
</script>
