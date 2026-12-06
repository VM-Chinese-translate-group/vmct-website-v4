<template>
  <div class="flex flex-wrap justify-center gap-2">
    <template v-for="(button, index) in buttons" :key="index">
      <RouterLink
        v-if="!preview && button.link.startsWith('/')"
        :to="button.link"
        :class="[buttonClass, linkClass, 'cursor-pointer']"
        @click="emit('activate')"
      >
        {{ button.text }}
      </RouterLink>
      <component
        :is="preview ? 'span' : button.link ? 'a' : 'button'"
        v-else
        v-bind="
          preview
            ? {}
            : button.link
              ? { href: button.link, target: '_blank', rel: 'noopener noreferrer' }
              : { type: 'button' }
        "
        :class="[
          buttonClass,
          button.link ? linkClass : 'border-0 [background:var(--btn-primary-bg)] text-white',
          !preview && 'cursor-pointer',
        ]"
        @click="emit('activate')"
      >
        {{ button.text || (preview ? t('siteAnnouncement.admin.popup.buttonText') : '') }}
      </component>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import type { EntryAnnouncementConfig } from '@/api/siteAnnouncement'

defineProps<{ buttons: EntryAnnouncementConfig['buttons']; preview?: boolean }>()
const emit = defineEmits<{ activate: [] }>()
const { t } = useI18n()
const buttonClass =
  'inline-flex min-h-11 min-w-0 items-center justify-center rounded-lg px-4 py-2 text-center text-sm no-underline font-inherit [overflow-wrap:anywhere] focus-visible:[outline:2px_solid_var(--info-1)] focus-visible:[outline-offset:2px]'
const linkClass =
  '[border:1px_solid_var(--switcher-border)] [background:var(--bg-white)] text-[var(--text-2)] hover:[background:var(--bg-soft)]'
</script>
