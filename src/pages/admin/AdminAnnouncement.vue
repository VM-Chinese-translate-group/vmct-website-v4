<template>
  <section class="cms-panel max-w-5xl">
    <form v-if="announcement" @submit.prevent="save" @input="notice = ''">
      <fieldset :disabled="saving" class="m-0 grid min-w-0 gap-6 border-0 p-0">
        <div class="grid items-start gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <fieldset class="m-0 grid min-w-0 gap-3 border-0 p-0">
            <legend class="mb-3 p-0 text-base font-700">
              {{ t('siteAnnouncement.admin.body') }}
            </legend>
            <label v-for="(label, locale) in languageLabels" :key="locale" class="cms-label">
              {{ label }}
              <textarea
                v-model.trim="announcement.messages[locale].body"
                :lang="locale"
                class="cms-field min-h-18 resize-y font-inherit"
                rows="2"
                maxlength="300"
                :required="announcement.enabled"
              />
            </label>
          </fieldset>

          <div
            class="grid min-w-0 gap-4 rounded-xl border border-[var(--switcher-border)] bg-[var(--bg-soft)] p-4"
          >
            <label class="flex w-fit cursor-pointer items-center gap-2 text-sm font-700">
              <input v-model="announcement.enabled" type="checkbox" class="m-0 size-4" />
              {{ t('siteAnnouncement.admin.enabled') }}
            </label>
            <label class="cms-label">
              {{ t('siteAnnouncement.admin.link') }}
              <input
                v-model.trim="announcement.link"
                class="cms-field font-mono"
                type="text"
                inputmode="url"
                maxlength="2048"
                placeholder="/map/eisoptrophobia"
              />
              <small class="font-400 text-[var(--text-2)]">
                {{ t('siteAnnouncement.admin.linkHint') }}
              </small>
            </label>
          </div>
        </div>

        <div
          class="flex flex-wrap items-center gap-3 border-t border-[var(--switcher-border)] pt-4"
        >
          <button class="cms-primary-button" type="submit" :disabled="saving">
            {{ t(saving ? 'siteAnnouncement.admin.saving' : 'siteAnnouncement.admin.save') }}
          </button>
          <p v-if="notice" class="m-0 text-sm text-[var(--text-2)]" role="status">{{ notice }}</p>
        </div>
      </fieldset>
    </form>
    <p v-else-if="loading" class="m-0 text-sm" role="status">
      {{ t('siteAnnouncement.admin.loading') }}
    </p>
    <button v-else class="cms-button" type="button" @click="load">
      {{ t('siteAnnouncement.admin.retry') }}
    </button>
    <p v-if="error" class="mb-0 text-sm text-red-600 dark:text-red-400" role="alert">{{ error }}</p>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { getAdminAnnouncement, saveAdminAnnouncement } from '@/api/contentAdmin'
import type { SiteAnnouncementConfig } from '@/api/siteAnnouncement'

const { t } = useI18n()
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
    error.value = cause instanceof Error ? cause.message : t('siteAnnouncement.admin.loadError')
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
    notice.value = t('siteAnnouncement.admin.saved')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('siteAnnouncement.admin.saveError')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
