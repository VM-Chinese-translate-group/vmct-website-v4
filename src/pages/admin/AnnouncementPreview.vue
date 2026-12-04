<template>
  <aside
    class="cms-panel grid min-w-0 gap-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="m-0 text-lg">{{ t('siteAnnouncement.admin.preview.title') }}</h2>
      <label class="flex items-center gap-2 text-sm font-700">
        {{ t('siteAnnouncement.admin.preview.language') }}
        <select v-model="previewLocale" class="cms-field">
          <option v-for="(label, code) in languages" :key="code" :value="code">{{ label }}</option>
        </select>
      </label>
    </div>

    <section class="grid min-w-0 gap-2">
      <h3 class="m-0 text-sm">{{ t('siteAnnouncement.admin.bannerTitle') }}</h3>
      <p v-if="!announcement.enabled" class="m-0 text-sm text-[var(--text-2)]">
        {{ t('siteAnnouncement.admin.preview.bannerHidden') }}
      </p>
      <SiteAnnouncement :preview="{ config: announcement, locale: previewLocale }" />
    </section>

    <section class="grid min-w-0 gap-2">
      <h3 class="m-0 text-sm">{{ t('siteAnnouncement.admin.popup.title') }}</h3>
      <p v-if="!popup.enabled" class="m-0 text-sm text-[var(--text-2)]">
        {{ t('siteAnnouncement.admin.preview.popupHidden') }}
      </p>
      <p
        v-else-if="!popup.locales.includes(previewLocale)"
        class="m-0 text-sm text-[var(--text-2)]"
      >
        {{ t('siteAnnouncement.admin.preview.popupLanguageHidden') }}
      </p>
      <div
        class="grid min-w-0 overflow-hidden rounded-2xl border border-[var(--switcher-border)] bg-[var(--bg-white)] [box-shadow:var(--card-shadow)]"
      >
        <div class="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <h4 class="m-0 text-[1.35rem] font-700 text-[var(--text-dark)] [overflow-wrap:anywhere]">
            {{ popup.title || t('siteAnnouncement.admin.popup.heading') }}
          </h4>
          <span
            aria-hidden="true"
            class="grid size-11 flex-none place-items-center text-[var(--text-2)]"
          >
            <Icon icon="lucide:x" class="size-5" />
          </span>
        </div>
        <div
          class="max-h-[min(24rem,42dvh)] overflow-auto overscroll-contain px-4 pb-5 sm:px-6"
          @click.prevent
        >
          <EntryAnnouncementBody :body="popup.body" />
        </div>
        <div
          v-if="popup.buttons.length"
          class="max-h-40 overflow-auto border-t border-[var(--switcher-border)] bg-[var(--bg-soft)] p-4"
        >
          <EntryAnnouncementButtons :buttons="popup.buttons" preview />
        </div>
      </div>
    </section>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SiteAnnouncementConfig } from '@/api/siteAnnouncement'
import EntryAnnouncementBody from '@/components/EntryAnnouncementBody.vue'
import EntryAnnouncementButtons from '@/components/EntryAnnouncementButtons.vue'
import SiteAnnouncement from '@/components/SiteAnnouncement.vue'
import { Icon } from '@/icons'
import type { AvailableLocales } from '@/plugins/i18n'

const props = defineProps<{
  announcement: SiteAnnouncementConfig
  languages: Record<AvailableLocales, string>
}>()
const { locale, t } = useI18n()
const previewLocale = ref(locale.value as AvailableLocales)
const popup = computed(() => props.announcement.popup)
</script>
