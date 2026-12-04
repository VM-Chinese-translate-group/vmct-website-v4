<template>
  <div class="flex flex-wrap justify-center gap-2">
    <component
      :is="
        preview ? 'span' : button.link ? (button.link.startsWith('/') ? RouterLink : 'a') : 'button'
      "
      v-for="(button, index) in buttons"
      :key="index"
      v-bind="
        preview
          ? {}
          : button.link.startsWith('/')
            ? { to: button.link }
            : button.link
              ? { href: button.link, target: '_blank', rel: 'noopener noreferrer' }
              : { type: 'button' }
      "
      class="inline-flex min-h-11 min-w-0 items-center justify-center rounded-lg px-4 py-2 text-center text-sm no-underline font-inherit [overflow-wrap:anywhere] focus-visible:[outline:2px_solid_var(--info-1)] focus-visible:[outline-offset:2px]"
      :class="[
        !preview && 'cursor-pointer',
        button.link
          ? '[border:1px_solid_var(--switcher-border)] [background:var(--bg-white)] text-[var(--text-2)] hover:[background:var(--bg-soft)]'
          : 'border-0 [background:var(--btn-primary-bg)] text-white',
      ]"
      @click="emit('activate')"
    >
      {{ button.text || (preview ? t('siteAnnouncement.admin.popup.buttonText') : '') }}
    </component>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import type { EntryAnnouncementConfig } from '@/api/siteAnnouncement'

defineProps<{ buttons: EntryAnnouncementConfig['buttons']; preview?: boolean }>()
const emit = defineEmits<{ activate: [] }>()
const { t } = useI18n()
</script>
