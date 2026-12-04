<template>
  <router-view />
  <SiteEntryAnnouncement v-if="!embedded" :popup="popup" />
  <TranslationFeedbackWidget v-if="!embedded" />
</template>

<script setup lang="ts">
import SiteEntryAnnouncement from '@/components/SiteEntryAnnouncement.vue'
import TranslationFeedbackWidget from '@/components/TranslationFeedbackWidget.vue'
import { provideSiteAnnouncement } from '@/composables/siteAnnouncement'
import { useSiteContent } from '@/content/store'
const { embedded } = useSiteContent()
const popup = provideSiteAnnouncement()
</script>
