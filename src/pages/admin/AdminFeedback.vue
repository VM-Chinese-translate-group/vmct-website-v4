<template>
  <section class="grid gap-4">
    <template v-if="itemId">
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="cms-button" :disabled="busy" @click="openItem('')">
          返回征集列表
        </button>
        <h2 class="m-0 break-all text-lg">{{ item?.display_name || '征集项目' }}</h2>
        <span v-if="item" class="text-sm text-[var(--text-2)]">{{ item.vote_count }} 票</span>
        <button
          v-if="item"
          type="button"
          class="cms-button"
          :disabled="busy"
          @click="openEditor(item, 'items')"
        >
          编辑项目
        </button>
      </div>
      <code class="break-all text-xs text-[var(--text-muted)]">{{ itemId }}</code>
      <div class="flex flex-wrap gap-2" role="group" aria-label="关联记录">
        <button
          v-for="(collection, key) in collections"
          :key="key"
          type="button"
          class="cms-button"
          :disabled="busy"
          :aria-pressed="section === key"
          :class="{ 'border-[var(--info-1)]! text-[var(--info-1)]!': section === key }"
          @click="selectSection(key)"
        >
          {{ collection.label }}
        </button>
      </div>
    </template>
    <div
      class="grid gap-4 rounded-xl border border-[var(--switcher-border)] bg-[var(--bg-soft)] p-4 max-sm:p-3"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 ref="listHeading" class="m-0 scroll-mt-24 text-lg">{{ activeTable.label }}</h2>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="cms-button" :disabled="loading || busy" @click="reload()">
            {{ $t('translationFeedback.refresh') }}
          </button>
          <button
            type="button"
            class="cms-primary-button"
            :disabled="busy || Boolean(itemId && !item)"
            @click="openEditor()"
          >
            新增{{ activeTable.singular }}
          </button>
        </div>
      </div>
      <form v-if="!itemId" @submit.prevent="search">
        <fieldset :disabled="busy" class="m-0 flex min-w-0 flex-wrap items-end gap-2 border-0 p-0">
          <label class="cms-label min-w-0 flex-[1_1_15rem]">
            搜索项目
            <input
              v-model="searchText"
              class="cms-field"
              type="search"
              maxlength="120"
              placeholder="名称、别名或 ID"
            />
          </label>
          <div class="cms-label min-w-36">
            <span>状态</span>
            <SelectMenu
              v-model="searchStatus"
              ariaLabel="筛选状态"
              :options="filterStatusOptions"
              variant="flat"
              style="--select-width: 100%; --select-menu-min-width: 100%"
            />
          </div>
          <button type="submit" class="cms-button">{{ $t('DownloadCards.filters') }}</button>
        </fieldset>
      </form>
    </div>
    <p v-if="notice" class="m-0 text-sm" role="status">{{ notice }}</p>
    <p v-if="error" class="m-0 text-sm text-[var(--warning-1)]" role="alert">{{ error }}</p>
    <p v-if="loading" class="m-0 text-sm" role="status">
      {{ itemId ? '正在加载…' : $t('translationFeedback.loading') }}
    </p>
    <div
      v-if="section === 'items' && rows.length"
      class="feedback-project-list rounded-xl border border-[var(--switcher-border)] bg-[var(--bg-soft)]"
      :aria-busy="loading"
    >
      <div
        class="hidden grid-cols-[var(--project-columns)] items-center gap-4 rounded-t-xl border-b border-[var(--switcher-border)] bg-[var(--bg-alt)] px-4 py-2.5 text-sm font-700 text-[var(--text-2)] lg:grid"
        aria-hidden="true"
      >
        <span
          v-for="column in itemTable.columns"
          :key="column.key"
          :class="{ 'text-center': column.key === 'vote_count' }"
        >
          {{ column.label }}
        </span>
        <span class="text-right">操作</span>
      </div>
      <ul class="m-0 list-none p-0" role="list">
        <AdminFeedbackProjectRow
          v-for="row in rows"
          :key="String(row.id)"
          :row="row"
          :draft="projectDrafts.get(String(row.id))"
          :categories="categoryOptions"
          :statuses="statusOptions"
          :subtypes="localizedSubtypes"
          :platforms="platformOptions"
          :disabled="busy || loading"
          :saving="savingProject === row.id"
          :error="projectErrors.get(String(row.id))"
          @update="updateProject(row, $event)"
          @save="saveProject(row, 'PUT')"
          @reset="resetProject(String(row.id))"
          @records="openItem(String(row.id))"
          @remove="removeProject(row)"
        />
      </ul>
    </div>
    <div
      v-else-if="rows.length"
      class="overflow-x-auto rounded-xl border border-[var(--switcher-border)] bg-[var(--bg-soft)]"
      :aria-busy="loading"
    >
      <table class="w-full border-collapse text-left text-sm">
        <thead>
          <tr class="border-b border-[var(--switcher-border)]">
            <th
              v-for="column in activeTable.columns"
              :key="column.key"
              class="px-3 py-2"
              scope="col"
            >
              {{ column.label }}
            </th>
            <th class="px-3 py-2" scope="col">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="String(row[activeTable.key])"
            class="border-b border-[var(--switcher-border)]"
          >
            <td
              v-for="column in activeTable.columns"
              :key="column.key"
              class="max-w-96 break-all px-3 py-2"
            >
              {{ cell(row, column.key) }}
            </td>
            <td class="px-3 py-2">
              <div class="flex gap-1.5 whitespace-nowrap">
                <button type="button" class="cms-button" @click="openEditor(row)">编辑</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p
      v-else-if="!loading && !error"
      class="m-0 rounded-xl bg-[var(--bg-soft)] p-6 text-center text-sm text-[var(--text-2)]"
    >
      暂无记录。
    </p>
    <FeedbackPagination
      :current-page="page"
      :page-count="pageCount"
      :disabled="loading || busy"
      @change="goToPage"
    />
  </section>

  <BaseDialog
    :open="Boolean(editing)"
    :title="`${editing?.row ? '编辑' : '新增'}${editTable.singular}`"
    :close-label="$t('downloadModal.close')"
    :close-on-backdrop="!saving"
    :close-on-escape="!saving"
    :show-close="!saving"
    @update:open="
      (open) => {
        if (!open && !saving) editing = null
      }
    "
  >
    <form v-if="editing" class="grid gap-3" @submit.prevent="save">
      <p v-if="editError" class="m-0 text-sm text-[var(--warning-1)]" role="alert">
        {{ editError }}
      </p>
      <template v-for="field in editTable.fields" :key="field.key">
        <fieldset v-if="field.key === 'subtypes'" class="min-w-0 m-0 border-0 p-0">
          <legend class="mb-1.5 p-0 text-sm font-600 text-[var(--text-2)]">
            {{ field.label }}
          </legend>
          <div class="flex flex-wrap gap-x-4 gap-y-2">
            <label
              v-for="subtype in availableSubtypes"
              :key="subtype"
              class="flex items-center gap-1.5 text-sm"
            >
              <input v-model="selectedSubtypes" type="checkbox" :value="subtype" />
              {{ subtypeLabel(form.category, subtype) }}
            </label>
          </div>
        </fieldset>
        <div v-else-if="field.options" class="cms-label">
          <span>{{ field.label }}</span>
          <SelectMenu
            :ariaLabel="field.label"
            :model-value="form[field.key] ?? ''"
            :options="field.options"
            variant="flat"
            style="--select-width: 100%"
            @update:model-value="updateEditorOption(field.key, $event)"
          />
        </div>
        <label v-else class="cms-label">
          {{ field.label }}
          <textarea
            v-if="field.key === 'note'"
            v-model="form[field.key]"
            class="cms-field"
            :maxlength="field.maxlength"
            rows="3"
          />
          <input
            v-else
            v-model="form[field.key]"
            class="cms-field"
            :type="field.type || 'text'"
            :required="field.required"
            :maxlength="field.maxlength"
            :readonly="section === 'votes' && field.key === 'voter_hash' && Boolean(editing.row)"
          />
        </label>
      </template>
      <div class="mt-2 flex flex-wrap justify-end gap-2">
        <button
          v-if="editing.row"
          type="button"
          class="cms-danger-button"
          :disabled="saving"
          @click="remove"
        >
          删除{{ editTable.singular }}
        </button>
        <button type="button" class="cms-button" :disabled="saving" @click="editing = null">
          {{ $t('translationFeedback.cancel') }}
        </button>
        <button type="submit" class="cms-primary-button" :disabled="saving">
          {{ saving ? '保存中…' : '保存' }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseDialog from '@/components/BaseDialog.vue'
import FeedbackPagination from '@/components/FeedbackPagination.vue'
import SelectMenu from '@/components/SelectMenu.vue'
import AdminFeedbackProjectRow from './AdminFeedbackProjectRow.vue'
import {
  changeAdminFeedback,
  getAdminFeedbackItem,
  listAdminFeedback,
  type FeedbackAdminCollection,
  type FeedbackAdminRow,
} from '@/api/contentAdmin'

type Section = 'items' | FeedbackAdminCollection
type Option = { value: string | number; label: string }
type Column = { key: string; label: string }
type Field = Column & { options?: Option[]; required?: boolean; maxlength?: number; type?: string }
type Table = { label: string; singular: string; key: string; columns: Column[]; fields: Field[] }

const { t, te } = useI18n()
const categories = computed(() => ({
  modpack: t('translationFeedback.categories.modpack'),
  map: t('translationFeedback.categories.map'),
  other: t('translationFeedback.categories.other'),
}))
const statuses = computed(() => ({
  candidate: t('translationFeedback.status.candidate'),
  planned: t('translationFeedback.status.planned'),
  translating: t('translationFeedback.status.translating'),
  completed: t('translationFeedback.status.completed'),
  hidden: '已隐藏',
}))
const subtypeOptions: Record<string, string[]> = {
  modpack: ['technology', 'adventure', 'kitchen_sink', 'magic', 'other'],
  map: ['puzzle', 'minigame', 'adventure', 'horror', 'parkour', 'other'],
  other: ['other'],
}
const results = { created: '创建项目', merged: '合并到已有项目' }
const platformOptions = [
  { value: '', label: '无' },
  ...['CurseForge', 'Modrinth', 'Planet Minecraft', 'Minecraft Maps', 'MapVerse'].map((value) => ({
    value,
    label: value,
  })),
]
const options = (values: Record<string, string>) =>
  Object.entries(values).map(([value, label]) => ({ value, label }))
const categoryOptions = computed(() => options(categories.value))
const statusOptions = computed(() => options(statuses.value))
const filterStatusOptions = computed(() => [
  { value: '', label: t('translationFeedback.allTypes') },
  ...statusOptions.value,
])
const localizedSubtypes = computed(() =>
  Object.fromEntries(
    Object.entries(subtypeOptions).map(([category, types]) => [
      category,
      types.map((value) => ({ value, label: subtypeLabel(category, value) })),
    ]),
  ),
)
const optionFlag = (yes: string, no: string) => [
  { value: 1, label: yes },
  { value: 0, label: no },
]
const categoryField = computed(() => ({
  key: 'category',
  label: t('translationFeedback.categoryLabel'),
  options: categoryOptions.value,
  required: true,
}))
const subtypeField = computed(() => ({
  key: 'subtypes',
  label: t('translationFeedback.filterTypeLabel'),
}))
const originalNameField = computed(() => ({
  key: 'original_name',
  label: t('translationFeedback.originalNameLabel'),
}))
const voterField = { key: 'voter_hash', label: '访客哈希', required: true, maxlength: 64 }
const created = { key: 'created_at', label: '创建时间' }
const itemTable = computed<Table>(() => ({
  label: '征集项目',
  singular: '项目',
  key: 'id',
  columns: [
    { key: 'display_name', label: '名称' },
    categoryField.value,
    subtypeField.value,
    { key: 'status', label: '状态' },
    { key: 'vote_count', label: '票数' },
  ],
  fields: [
    { key: 'display_name', label: '项目名称', required: true, maxlength: 120 },
    categoryField.value,
    subtypeField.value,
    { key: 'status', label: '状态', options: statusOptions.value, required: true },
    { key: 'cover_url', label: '封面地址', type: 'url', maxlength: 2048 },
    {
      key: 'cover_platform',
      label: '封面平台',
      options: platformOptions,
    },
  ],
}))
const collections = computed<Record<FeedbackAdminCollection, Table>>(() => ({
  sources: {
    label: t('translationFeedback.sourceUrlLabel'),
    singular: '来源',
    key: 'normalized_url',
    columns: [
      { key: 'platform', label: '平台' },
      { key: 'url', label: '链接' },
      { key: 'is_primary', label: '主要来源' },
      created,
    ],
    fields: [
      {
        key: 'url',
        label: t('translationFeedback.sourceUrlLabel'),
        type: 'url',
        required: true,
        maxlength: 2048,
      },
      { key: 'is_primary', label: '主要来源', options: optionFlag('是', '否'), required: true },
    ],
  },
  aliases: {
    label: '项目别名',
    singular: '别名',
    key: 'normalized_alias',
    columns: [{ key: 'alias', label: '别名' }, created],
    fields: [{ key: 'alias', label: '别名', required: true, maxlength: 120 }],
  },
  submissions: {
    label: '提交记录',
    singular: '提交记录',
    key: 'id',
    columns: [
      originalNameField.value,
      categoryField.value,
      subtypeField.value,
      { key: 'note', label: '备注' },
      { key: 'result', label: '处理结果' },
      created,
    ],
    fields: [
      { ...originalNameField.value, required: true, maxlength: 120 },
      categoryField.value,
      subtypeField.value,
      { key: 'note', label: '备注', maxlength: 500 },
      voterField,
      { key: 'result', label: '处理结果', options: options(results), required: true },
    ],
  },
  votes: {
    label: '投票记录',
    singular: '投票记录',
    key: 'voter_hash',
    columns: [
      voterField,
      { key: 'active', label: '状态' },
      { key: 'updated_at', label: '更新时间' },
    ],
    fields: [
      voterField,
      { key: 'active', label: '状态', options: optionFlag('有效', '已撤回'), required: true },
    ],
  },
}))

const itemId = ref('')
const item = ref<FeedbackAdminRow>()
const section = ref<Section>('items')
const activeTable = computed(() =>
  section.value === 'items' ? itemTable.value : collections.value[section.value],
)
const rows = ref<FeedbackAdminRow[]>([])
const listHeading = ref<HTMLElement>()
const page = ref(1)
const itemPage = ref(1)
const pageCount = ref(0)
const loading = ref(false)
const saving = ref(false)
const savingProject = ref('')
const busy = computed(() => saving.value || Boolean(savingProject.value))
const projectDrafts = reactive(new Map<string, FeedbackAdminRow>())
const projectErrors = reactive(new Map<string, string>())
const error = ref('')
const notice = ref('')
const searchText = ref('')
const searchStatus = ref('')
let filters = new URLSearchParams()
let requestId = 0
const editing = ref<{ section: Section; row?: FeedbackAdminRow } | null>(null)
const editTable = computed(() => {
  const current = editing.value?.section
  return !current || current === 'items' ? itemTable.value : collections.value[current]
})
const form = ref<FeedbackAdminRow>({})
const selectedSubtypes = ref<string[]>([])
const availableSubtypes = computed(() => subtypeOptions[String(form.value.category)] || [])
const editError = ref('')

function subtypeLabel(category: unknown, subtype: string) {
  const key = `translationFeedback.types.${category}.${subtype}`
  return te(key) ? t(key) : subtype
}

function cell(row: FeedbackAdminRow, key: string) {
  const value = row[key]
  if (key === 'category') return categories.value[value as keyof typeof categories.value] || value
  if (key === 'status') return statuses.value[value as keyof typeof statuses.value] || value
  if (key === 'result') return results[value as keyof typeof results] || value
  if (key === 'subtypes')
    return (
      String(value || row.subtype || '')
        .split(',')
        .filter(Boolean)
        .map((type) => subtypeLabel(row.category, type))
        .join('、') || '—'
    )
  if (key === 'is_primary') return value === 1 ? '是' : '否'
  if (key === 'active') return value === 1 ? '有效' : '已撤回'
  return value ?? '—'
}

async function reload(clear = false) {
  const current = ++requestId
  const id = itemId.value || undefined
  const collection = section.value === 'items' ? undefined : section.value
  const params = new URLSearchParams(id ? undefined : filters)
  params.set('page', String(page.value))
  if (clear) {
    rows.value = []
    notice.value = ''
  }
  error.value = ''
  loading.value = true
  try {
    const [listing, detail] = await Promise.all([
      listAdminFeedback(params, id, collection),
      id ? getAdminFeedbackItem(id) : null,
    ])
    if (current !== requestId) return
    pageCount.value = listing.totalPages
    const lastPage = Math.max(1, listing.totalPages)
    if (page.value > lastPage) {
      page.value = lastPage
      await reload()
      return
    }
    rows.value = listing.rows
    item.value = detail?.item
  } catch (cause) {
    if (current === requestId) error.value = message(cause)
  } finally {
    if (current === requestId) loading.value = false
  }
}

function search() {
  if (busy.value) return
  filters = new URLSearchParams({ q: searchText.value, status: searchStatus.value })
  page.value = 1
  pageCount.value = 0
  void reload(true)
}

function goToPage(nextPage: number) {
  if (loading.value || busy.value || nextPage === page.value) return
  page.value = nextPage
  if (listHeading.value && listHeading.value.getBoundingClientRect().top < 96) {
    listHeading.value.scrollIntoView({ block: 'start' })
  }
  void reload(true)
}

function openItem(id: string) {
  if (!itemId.value && id) itemPage.value = page.value
  itemId.value = id
  item.value = undefined
  section.value = id ? 'sources' : 'items'
  page.value = id ? 1 : itemPage.value
  pageCount.value = 0
  void reload(true)
}

function selectSection(collection: FeedbackAdminCollection) {
  if (section.value === collection) return
  section.value = collection
  page.value = 1
  pageCount.value = 0
  void reload(true)
}

function updateProject(row: FeedbackAdminRow, changes: FeedbackAdminRow) {
  const id = String(row.id)
  const draft = { ...projectDrafts.get(id) }
  for (const [key, value] of Object.entries(changes)) {
    const original = key === 'subtypes' ? row.subtypes || row.subtype || '' : (row[key] ?? '')
    if (value === original) delete draft[key]
    else draft[key] = value
  }
  projectErrors.delete(id)
  if (Object.keys(draft).length) projectDrafts.set(id, draft)
  else projectDrafts.delete(id)
}

function resetProject(id: string) {
  projectDrafts.delete(id)
  projectErrors.delete(id)
}

async function saveProject(row: FeedbackAdminRow, method: 'PUT' | 'DELETE') {
  const id = String(row.id)
  const draft = projectDrafts.get(id)
  if (busy.value || loading.value || (method === 'PUT' && !draft)) return
  const values: FeedbackAdminRow = {
    ...row,
    subtypes: row.subtypes || row.subtype || '',
    ...draft,
  }
  const fields = Object.fromEntries(
    itemTable.value.fields.map(({ key }) => [
      key,
      typeof values[key] === 'string' ? values[key].trim() : values[key],
    ]),
  )
  savingProject.value = id
  projectErrors.delete(id)
  notice.value = ''
  try {
    await changeAdminFeedback(
      method,
      id,
      undefined,
      undefined,
      method === 'PUT' ? fields : undefined,
    )
    if (method === 'PUT') Object.assign(row, fields)
    else rows.value = rows.value.filter((entry) => entry !== row)
    resetProject(id)
    await reload()
    notice.value = method === 'DELETE' ? '项目已删除。' : '项目已保存。'
  } catch (cause) {
    projectErrors.set(id, message(cause))
  } finally {
    savingProject.value = ''
  }
}

function removeProject(row: FeedbackAdminRow) {
  if (window.confirm(`删除「${row.display_name}」及其全部来源、别名、提交和投票记录？`)) {
    void saveProject(row, 'DELETE')
  }
}

function openEditor(row?: FeedbackAdminRow, target = section.value) {
  const table = target === 'items' ? itemTable.value : collections.value[target]
  const draft = target === 'items' && row ? projectDrafts.get(String(row.id)) : undefined
  const values = row ? { ...row, ...draft } : undefined
  const defaults: FeedbackAdminRow = {
    category: item.value?.category || 'modpack',
    status: 'candidate',
    is_primary: 0,
    active: 1,
    result: 'merged',
  }
  form.value = Object.fromEntries(
    table.fields.map((field) => [
      field.key,
      values ? (values[field.key] ?? '') : (defaults[field.key] ?? ''),
    ]),
  )
  selectedSubtypes.value = String(
    draft?.subtypes ??
      (row?.subtypes ||
        row?.subtype ||
        (target === 'submissions' ? item.value?.subtypes || item.value?.subtype || '' : '')),
  )
    .split(',')
    .filter(Boolean)
  editError.value = ''
  editing.value = { section: target, row }
}

function message(cause: unknown) {
  return cause instanceof Error ? cause.message : '操作失败，请重试。'
}

async function persist(method: 'POST' | 'PUT' | 'DELETE') {
  const edit = editing.value
  if (!edit || busy.value) return
  const collection = edit.section === 'items' ? undefined : edit.section
  const key = edit.row ? String(edit.row[editTable.value.key]) : undefined
  saving.value = true
  editError.value = ''
  try {
    const values =
      method === 'DELETE'
        ? undefined
        : { ...form.value, subtypes: selectedSubtypes.value.join(',') }
    await changeAdminFeedback(
      method,
      collection ? itemId.value : key,
      collection,
      collection ? key : undefined,
      values,
    )
    if (key && !collection) resetProject(key)
    editing.value = null
    if (method === 'DELETE' && !collection && itemId.value) {
      openItem('')
    } else {
      if (method === 'POST') page.value = 1
      await reload()
    }
    notice.value = method === 'DELETE' ? '记录已删除。' : '记录已保存。'
  } catch (cause) {
    editError.value = message(cause)
  } finally {
    saving.value = false
  }
}

function updateEditorOption(key: string, value: string | number) {
  if (key === 'category' && form.value[key] !== value) selectedSubtypes.value = []
  form.value[key] = value
}

function save() {
  const missing = editTable.value.fields.find(
    (field) =>
      field.required &&
      field.options &&
      !field.options.some((option) => option.value === form.value[field.key]),
  )
  if (missing) {
    editError.value = `请选择${missing.label}。`
    return
  }
  void persist(editing.value?.row ? 'PUT' : 'POST')
}

function remove() {
  const prompt =
    editing.value?.section === 'items'
      ? '删除此项目及其全部来源、别名、提交和投票记录？'
      : `删除此${editTable.value.singular}？`
  if (window.confirm(prompt)) void persist('DELETE')
}

onMounted(() => void reload())
onBeforeUnmount(() => {
  requestId++
})
</script>

<style scoped>
.feedback-project-list {
  --project-columns: minmax(0, 2fr) minmax(6rem, 0.8fr) minmax(8rem, 1.2fr) minmax(6.5rem, 0.8fr)
    3rem 9.25rem;
}
</style>
