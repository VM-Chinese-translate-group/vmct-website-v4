<template>
  <section class="cms-panel">
    <h2 class="m-0 text-xl">横幅公告</h2>
    <p class="text-sm text-[var(--text-2)]">保存后立即生效，访客已打开的页面会自动刷新公告。</p>
    <form v-if="announcement" class="grid gap-4" @submit.prevent="save" @input="notice = ''">
      <fieldset :disabled="saving" class="m-0 grid min-w-0 gap-4 border-0 p-0">
        <label class="flex w-fit items-center gap-2 text-sm font-600">
          <input v-model="announcement.enabled" type="checkbox" />
          显示横幅公告
        </label>
        <div class="grid grid-cols-3 gap-4 max-lg:grid-cols-1">
          <fieldset
            v-for="(label, locale) in languageLabels"
            :key="locale"
            class="m-0 grid min-w-0 gap-2 rounded-lg border border-[var(--switcher-border)] p-3"
          >
            <legend class="px-1 text-sm font-700">{{ label }}</legend>
            <label class="grid gap-1 text-sm">
              公告正文
              <textarea
                v-model.trim="announcement.messages[locale].body"
                class="cms-field"
                rows="2"
                maxlength="300"
                :required="announcement.enabled"
              />
            </label>
            <label class="grid gap-1 text-sm">
              按钮文字
              <input
                v-model.trim="announcement.messages[locale].action"
                class="cms-field"
                maxlength="40"
                :required="Boolean(announcement.messages[locale].link)"
              />
            </label>
            <label class="grid gap-1 text-sm">
              跳转链接
              <input
                v-model.trim="announcement.messages[locale].link"
                class="cms-field"
                maxlength="2048"
                placeholder="/map/example 或 https://example.com"
              />
            </label>
          </fieldset>
        </div>
        <button class="cms-button w-fit" type="submit">
          {{ saving ? '正在保存…' : '保存公告' }}
        </button>
      </fieldset>
    </form>
    <p v-else-if="loading" class="text-sm" role="status">正在读取公告…</p>
    <button v-else class="cms-button" type="button" @click="load">重新读取公告</button>
    <p v-if="error" class="mb-0 text-sm text-red-600 dark:text-red-400" role="alert">{{ error }}</p>
    <p v-if="notice" class="mb-0 text-sm" role="status">{{ notice }}</p>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getAdminAnnouncement, saveAdminAnnouncement } from '@/api/contentAdmin'
import type { SiteAnnouncementConfig } from '@/api/siteAnnouncement'

const languageLabels = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  'en-US': 'English',
} as const
const announcement = ref<SiteAnnouncementConfig>()
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    announcement.value = await getAdminAnnouncement()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '读取公告失败'
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!announcement.value || saving.value) return
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    announcement.value = await saveAdminAnnouncement(announcement.value)
    notice.value = '公告已保存。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '保存公告失败'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
