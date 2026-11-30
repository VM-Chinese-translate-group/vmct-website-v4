import type { AvailableLocales } from '@/plugins/i18n'

export interface AnnouncementMessage {
  body: string
  action: string
  link: string
}

export interface SiteAnnouncementConfig {
  enabled: boolean
  messages: Record<AvailableLocales, AnnouncementMessage>
}

export async function getSiteAnnouncement(signal: AbortSignal): Promise<SiteAnnouncementConfig> {
  const response = await fetch('/api/content/announcement', { signal, cache: 'no-store' })
  if (!response.ok) throw new Error('公告加载失败')
  return response.json()
}
