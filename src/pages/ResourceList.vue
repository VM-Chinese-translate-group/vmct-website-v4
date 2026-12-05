<template>
  <div class="resource-list-page [background:var(--bg-off-white)]">
    <DownloadCards
      :key="showLoaderFilter ? 'modpacks' : 'maps'"
      :mods="resources"
      :show-loader-filter="showLoaderFilter"
    />
  </div>
</template>

<script setup lang="ts">
import DownloadCards from '@/layout/DownloadCards.vue'
import { useSiteContent } from '@/content/store'

defineProps<{ showLoaderFilter: boolean }>()
const { resources } = useSiteContent()
</script>
