<template>
  <section class="grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
    <form v-if="announcement" class="cms-panel min-w-0" @submit.prevent="save" @input="notice = ''">
      <fieldset :disabled="saving" class="m-0 grid min-w-0 gap-6 border-0 p-0">
        <h2 class="m-0 text-lg">{{ t('siteAnnouncement.admin.bannerTitle') }}</h2>
        <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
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
            <label class="relative flex w-fit cursor-pointer items-center gap-2 text-sm font-700">
              <input v-model="announcement.enabled" type="checkbox" class="sr-only" />
              <CheckboxIndicator :checked="announcement.enabled" />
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

        <section class="grid min-w-0 gap-4 border-t border-[var(--switcher-border)] pt-6">
          <h2 class="m-0 text-lg">{{ t('siteAnnouncement.admin.popup.title') }}</h2>
          <label class="relative flex w-fit cursor-pointer items-center gap-2 text-sm font-700">
            <input v-model="announcement.popup.enabled" type="checkbox" class="sr-only" />
            <CheckboxIndicator :checked="announcement.popup.enabled" />
            {{ t('siteAnnouncement.admin.popup.enabled') }}
          </label>
          <fieldset class="m-0 flex flex-wrap gap-x-4 gap-y-2 border-0 p-0 text-sm">
            <legend class="mb-2 p-0 font-700">
              {{ t('siteAnnouncement.admin.popup.languages') }}
            </legend>
            <label
              v-for="(label, locale) in languageLabels"
              :key="locale"
              class="relative flex cursor-pointer items-center gap-2"
            >
              <input
                v-model="announcement.popup.locales"
                type="checkbox"
                :value="locale"
                class="sr-only"
              />
              <CheckboxIndicator :checked="announcement.popup.locales.includes(locale)" />
              {{ label }}
            </label>
          </fieldset>
          <label class="cms-label">
            {{ t('siteAnnouncement.admin.popup.heading') }}
            <input
              v-model.trim="announcement.popup.title"
              type="text"
              class="cms-field"
              maxlength="120"
              :required="announcement.popup.enabled"
            />
          </label>
          <label class="cms-label">
            {{ t('siteAnnouncement.admin.popup.body') }}
            <textarea
              v-model="announcement.popup.body"
              class="cms-field resize-y font-inherit"
              rows="8"
              maxlength="10000"
              :required="announcement.popup.enabled"
            />
          </label>
          <fieldset class="m-0 grid min-w-0 gap-3 border-0 p-0">
            <legend class="mb-2 p-0 text-sm font-700">
              {{
                t('siteAnnouncement.admin.popup.buttons', {
                  count: announcement.popup.buttons.length,
                })
              }}
            </legend>
            <p class="m-0 text-sm text-[var(--text-2)]">
              {{ t('siteAnnouncement.admin.popup.buttonHint') }}
            </p>
            <div
              v-for="(button, index) in announcement.popup.buttons"
              :key="index"
              class="grid min-w-0 items-end gap-3 rounded-xl border border-[var(--switcher-border)] bg-[var(--bg-soft)] p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]"
            >
              <label class="cms-label">
                {{ t('siteAnnouncement.admin.popup.buttonText') }}
                <input
                  v-model.trim="button.text"
                  type="text"
                  class="cms-field"
                  maxlength="80"
                  :required="announcement.popup.enabled"
                />
              </label>
              <label class="cms-label">
                {{ t('siteAnnouncement.admin.link') }}
                <input
                  v-model.trim="button.link"
                  type="text"
                  inputmode="url"
                  class="cms-field font-mono"
                  maxlength="2048"
                />
              </label>
              <button
                type="button"
                class="cms-button justify-self-start"
                @click="removeButton(index)"
              >
                {{ t('siteAnnouncement.admin.popup.removeButton') }}
              </button>
            </div>
            <button type="button" class="cms-button justify-self-start" @click="addButton">
              {{ t('siteAnnouncement.admin.popup.addButton') }}
            </button>
          </fieldset>
          <p class="m-0 text-sm text-[var(--text-2)]">
            {{ t('siteAnnouncement.admin.popup.versionHint') }}
          </p>
        </section>

        <div
          class="flex flex-wrap items-center gap-3 border-t border-[var(--switcher-border)] pt-4"
        >
          <button class="cms-primary-button" type="submit" :disabled="saving">
            {{ t(saving ? 'siteAnnouncement.admin.saving' : 'siteAnnouncement.admin.save') }}
          </button>
          <button
            v-if="announcement.popup.enabled"
            class="cms-button"
            type="submit"
            value="republish"
          >
            {{ t('siteAnnouncement.admin.popup.republish') }}
          </button>
          <p v-if="notice" class="m-0 text-sm text-[var(--text-2)]" role="status">{{ notice }}</p>
        </div>
      </fieldset>
      <p v-if="error" class="mb-0 text-sm text-red-600 dark:text-red-400" role="alert">
        {{ error }}
      </p>
    </form>
    <div v-else class="cms-panel">
      <p v-if="loading" class="m-0 text-sm" role="status">
        {{ t('siteAnnouncement.admin.loading') }}
      </p>
      <button v-else class="cms-button" type="button" @click="load">
        {{ t('siteAnnouncement.admin.retry') }}
      </button>
      <p v-if="error" class="mb-0 text-sm text-red-600 dark:text-red-400" role="alert">
        {{ error }}
      </p>
    </div>
    <AnnouncementPreview
      v-if="announcement"
      :announcement="announcement"
      :languages="languageLabels"
    />
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { getAdminAnnouncement, saveAdminAnnouncement } from '@/api/contentAdmin'
import type { SiteAnnouncementConfig } from '@/api/siteAnnouncement'
import CheckboxIndicator from '@/components/CheckboxIndicator.vue'
import AnnouncementPreview from './AnnouncementPreview.vue'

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

function addButton() {
  announcement.value?.popup.buttons.push({ text: '', link: '' })
  notice.value = ''
}

function removeButton(index: number) {
  announcement.value?.popup.buttons.splice(index, 1)
  notice.value = ''
}

async function save(event: SubmitEvent) {
  if (!announcement.value || saving.value) return
  const republish = event.submitter?.getAttribute('value') === 'republish'
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    announcement.value = await saveAdminAnnouncement(announcement.value, republish)
    notice.value = t(
      republish ? 'siteAnnouncement.admin.popup.republished' : 'siteAnnouncement.admin.saved',
    )
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('siteAnnouncement.admin.saveError')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
