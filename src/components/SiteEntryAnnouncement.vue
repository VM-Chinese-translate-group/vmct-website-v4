<template>
  <BaseDialog
    :open="open"
    :title="announcement?.title ?? ''"
    :close-label="t('siteAnnouncement.popup.close')"
    width="720px"
    class="entry-announcement-popup"
    @update:open="dismissAnnouncement"
  >
    <EntryAnnouncementBody :body="announcement?.body ?? ''" />
    <template v-if="announcement?.buttons.length" #footer>
      <EntryAnnouncementButtons :buttons="announcement.buttons" @activate="dismissAnnouncement" />
    </template>
  </BaseDialog>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BaseDialog from '@/components/BaseDialog.vue'
import EntryAnnouncementBody from '@/components/EntryAnnouncementBody.vue'
import EntryAnnouncementButtons from '@/components/EntryAnnouncementButtons.vue'
import type { EntryAnnouncementConfig } from '@/api/siteAnnouncement'
import type { AvailableLocales } from '@/plugins/i18n'
import { isAprilFoolsSkippedPath } from '@/utils/aprilFools'

const props = defineProps<{ popup?: EntryAnnouncementConfig }>()
const route = useRoute()
const { locale, t } = useI18n()
const seenVersions = new Set<string>()
const openVersion = ref<string>()
let mounted = false
const announcement = computed(() => {
  const popup = props.popup
  if (
    popup?.enabled &&
    popup.locales.includes(locale.value as AvailableLocales) &&
    !isAprilFoolsSkippedPath(route.path)
  )
    return popup
})
const open = computed(() =>
  Boolean(announcement.value && openVersion.value === announcement.value.version),
)
function dismissAnnouncement() {
  openVersion.value = undefined
}

function showAnnouncement() {
  const version = announcement.value?.version
  if (openVersion.value === version) return
  dismissAnnouncement()
  if (!version || document.hidden || seenVersions.has(version)) return

  const key = `site-announcement:${version}`
  const showIfUnseen = () => {
    if (
      !mounted ||
      announcement.value?.version !== version ||
      document.hidden ||
      seenVersions.has(version)
    )
      return

    seenVersions.add(version)
    try {
      if (window.localStorage.getItem(key) !== null) return
      window.localStorage.setItem(key, '1')
    } catch {
      // The in-memory record still applies until the page is reloaded.
    }
    openVersion.value = version
  }

  if (navigator.locks) void navigator.locks.request(key, showIfUnseen).catch(showIfUnseen)
  else showIfUnseen()
}

watch(announcement, showAnnouncement, { flush: 'post' })
onMounted(() => {
  mounted = true
  showAnnouncement()
})
onUnmounted(() => {
  mounted = false
})
</script>
