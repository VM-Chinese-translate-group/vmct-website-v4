import { computed, inject, onMounted, onUnmounted, provide, shallowRef, watch } from 'vue'
import type { InjectionKey, ShallowRef } from 'vue'
import { getSiteAnnouncement, type SiteAnnouncementConfig } from '@/api/siteAnnouncement'
import { useSiteContent } from '@/content/store'

const announcementKey: InjectionKey<ShallowRef<SiteAnnouncementConfig | undefined>> =
  Symbol('site-announcement')

export function provideSiteAnnouncement() {
  const { state, embedded } = useSiteContent()
  const banner = shallowRef(state.value.announcement)
  const live = shallowRef<SiteAnnouncementConfig>()
  provide(announcementKey, banner)

  watch(
    () => state.value.announcement,
    (next) => {
      if (next) banner.value = next
    },
  )

  let refreshTimer: number | undefined
  let refreshRequest: AbortController | undefined

  async function refreshAnnouncement() {
    if (document.hidden || refreshRequest) return
    const request = new AbortController()
    const snapshot = state.value
    refreshRequest = request
    try {
      const next = await getSiteAnnouncement(request.signal)
      if (request.signal.aborted) return
      live.value = next
      if (state.value === snapshot) banner.value = next
    } catch {
      // Retry on the next refresh and keep the last loaded configuration.
    } finally {
      refreshRequest = undefined
    }
  }

  onMounted(() => {
    if (embedded.value) return
    void refreshAnnouncement()
    refreshTimer = window.setInterval(refreshAnnouncement, 30_000)
    document.addEventListener('visibilitychange', refreshAnnouncement)
  })

  onUnmounted(() => {
    if (refreshTimer !== undefined) window.clearInterval(refreshTimer)
    document.removeEventListener('visibilitychange', refreshAnnouncement)
    refreshRequest?.abort()
  })

  // Wait for the public API before showing a popup from a cached page load.
  return computed(() => live.value?.popup)
}

export function useSiteAnnouncement() {
  return inject(announcementKey)!
}
