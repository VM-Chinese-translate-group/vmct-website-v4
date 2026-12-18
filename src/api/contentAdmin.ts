import type { SiteAnnouncementConfig } from './siteAnnouncement'

const API_BASE = '/api/content/admin'
const PASSWORD_ITERATIONS = 100

export interface ContentPageSummary {
  id: string
  path: string
  publishedPath: string | null
  draftFrontmatter: string
  state: 'draft' | 'published' | 'archived'
  hasUnpublishedChanges?: boolean | number
  draftVersion: number
  publishedRevision: number | null
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

export interface ContentRevisionSummary {
  revision: number
  path: string
  message: string | null
  publishedAt: string
}

export interface ContentRevision extends ContentRevisionSummary {
  frontmatter: string
  body: string
}

export interface DeploymentResult {
  requested: boolean
  error?: string
  mode?: 'dynamic'
}

export interface ContentPage extends ContentPageSummary {
  draftFrontmatter: string
  draftBody: string
  publishedFrontmatter: string | null
  publishedBody: string | null
}

export class ContentApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public page?: ContentPage,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(API_BASE + path, {
    ...init,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  })
  const body = (await response.json().catch(() => null)) as {
    error?: string
    code?: string
    page?: ContentPage
  } | null
  if (!response.ok) {
    if (
      [401, 403].includes(response.status) &&
      !path.startsWith('/auth/') &&
      typeof window !== 'undefined'
    )
      window.dispatchEvent(new Event('content-session-expired'))
    throw new ContentApiError(
      body?.error || 'HTTP ' + response.status,
      response.status,
      body?.code,
      body?.page,
    )
  }
  return body as T
}

export function getContentAuthStatus() {
  return request<{
    needsSetup: boolean
    managedByEnvironment: boolean
    authMode?: 'vmpm'
    ssoOrigin?: string
  }>('/auth/status')
}

export type FeedbackAdminCollection = 'sources' | 'aliases' | 'submissions' | 'votes'
export type FeedbackAdminRow = Record<string, string | number | null | undefined>

function feedbackPath(id?: string, collection?: FeedbackAdminCollection) {
  return (
    '/feedback' + (id ? `/${encodeURIComponent(id)}` : '') + (collection ? `/${collection}` : '')
  )
}

export function listAdminFeedback(
  params: URLSearchParams,
  id?: string,
  collection?: FeedbackAdminCollection,
) {
  return request<{ rows: FeedbackAdminRow[]; totalPages: number }>(
    feedbackPath(id, collection) + '?' + params,
  )
}

export function getAdminFeedbackItem(id: string) {
  return request<{ item: FeedbackAdminRow }>(feedbackPath(id))
}

export function changeAdminFeedback(
  method: 'POST' | 'PUT' | 'DELETE',
  id?: string,
  collection?: FeedbackAdminCollection,
  key?: string,
  values?: FeedbackAdminRow,
) {
  return request<{ id?: string; ok?: boolean }>(feedbackPath(id, collection), {
    method,
    body: key || values ? JSON.stringify({ ...values, key }) : undefined,
  })
}

export function loginContentWithVmpm(ticket: string) {
  return request<{ ok: true }>('/auth/login', { method: 'POST', body: JSON.stringify({ ticket }) })
}

export async function loginContentWithVmpmToken(token: string) {
  const response = await fetch('/__dev/vmpm-ticket', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'omit',
    redirect: 'error',
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || result?.code !== 0 || typeof result.data?.ticket !== 'string')
    throw new Error('无法验证 VMPM 管理员会话，请确认登录状态和管理权限。')
  return loginContentWithVmpm(result.data.ticket)
}

interface AuthChallenge {
  id: string
  challenge: string
  salt: string
  iterations: number
  needsSetup: boolean
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(
    atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')),
    (item) => item.charCodeAt(0),
  )
}

function toBase64Url(value: ArrayBuffer) {
  let binary = ''
  for (const byte of new Uint8Array(value)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

async function deriveVerifier(password: string, salt: string, iterations: number) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  return toBase64Url(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64Url(salt), iterations },
      key,
      256,
    ),
  )
}

async function createProof(verifier: string, challenge: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    fromBase64Url(verifier),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return toBase64Url(
    await crypto.subtle.sign(
      'HMAC',
      key,
      new TextEncoder().encode(`vmct-content-admin-v1:${challenge}`),
    ),
  )
}

async function challenge() {
  return request<AuthChallenge>('/auth/challenge')
}

function legacyLoginContentAdmin(password: string) {
  return request<{ ok: true }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  })
}

export function setupContentAdmin(password: string) {
  return challenge().then(async (auth) => {
    const verifier = await deriveVerifier(password, auth.salt, auth.iterations)
    return request<{ ok: true }>('/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ challengeId: auth.id, verifier }),
    })
  })
}

export function loginContentAdmin(password: string) {
  return challenge()
    .then(async (auth) => {
      if (auth.needsSetup) throw new Error('后台尚未初始化')
      const verifier = await deriveVerifier(password, auth.salt, auth.iterations)
      const proof = await createProof(verifier, auth.challenge)
      return request<{ ok: true }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ challengeId: auth.id, proof }),
      })
    })
    .catch((error) => {
      // The development proxy can point at an already deployed Function during
      // a staged rollout. Keep the existing login working until that Function
      // receives the challenge-response deployment.
      if (error instanceof ContentApiError && error.status === 404)
        return legacyLoginContentAdmin(password)
      throw error
    })
}

export async function changeContentAdminPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const saltText = toBase64Url(salt.buffer)
  const verifier = await deriveVerifier(password, saltText, PASSWORD_ITERATIONS)
  return request<{ ok: true }>('/auth/password', {
    method: 'PUT',
    body: JSON.stringify({ salt: saltText, verifier }),
  })
}

export function logoutContentAdmin() {
  return request<{ ok: true }>('/auth/logout', { method: 'POST', body: '{}' })
}

export function getContentSettings() {
  return request<{ deploymentHookUrl: string }>('/settings')
}

export function saveContentSettings(deploymentHookUrl: string) {
  return request<{ deploymentHookUrl: string }>('/settings', {
    method: 'PUT',
    body: JSON.stringify({ deploymentHookUrl }),
  })
}

export function getAdminAnnouncement() {
  return request<SiteAnnouncementConfig>('/announcement')
}

export function saveAdminAnnouncement(
  announcement: SiteAnnouncementConfig,
  republishPopup: boolean,
) {
  return request<SiteAnnouncementConfig>('/announcement', {
    method: 'PUT',
    body: JSON.stringify({ ...announcement, republishPopup }),
  })
}

export function listContentPages() {
  return request<{ pages: ContentPageSummary[] }>('/pages')
}

export function getContentPage(id: string) {
  return request<{ page: ContentPage }>('/pages/' + encodeURIComponent(id))
}

export function createContentPage(input: { path: string; frontmatter: string; body: string }) {
  return request<{ page: ContentPage }>('/pages', { method: 'POST', body: JSON.stringify(input) })
}

export function saveContentDraft(
  id: string,
  input: { path: string; frontmatter: string; body: string; expectedDraftVersion: number },
) {
  return request<{ page: ContentPage }>('/pages/' + encodeURIComponent(id), {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function discardContentDraft(id: string, expectedDraftVersion: number) {
  return request<{ page: ContentPage }>('/pages/' + encodeURIComponent(id) + '/discard-draft', {
    method: 'POST',
    body: JSON.stringify({ expectedDraftVersion }),
  })
}

export function publishContentPage(id: string, expectedDraftVersion: number, message = '') {
  return request<{ page: ContentPage; deployment: DeploymentResult }>(
    '/pages/' + encodeURIComponent(id) + '/publish',
    { method: 'POST', body: JSON.stringify({ expectedDraftVersion, message }) },
  )
}

export function publishContentPages(
  pages: Array<{ id: string; expectedDraftVersion: number }>,
  message = '',
) {
  return request<{ pages: ContentPage[]; deployment: DeploymentResult }>('/pages/publish-batch', {
    method: 'POST',
    body: JSON.stringify({ pages, message }),
  })
}

export function archiveContentPage(id: string, expectedDraftVersion: number) {
  return request<{ page: ContentPage; deployment: DeploymentResult }>(
    '/pages/' + encodeURIComponent(id) + '/archive',
    { method: 'POST', body: JSON.stringify({ expectedDraftVersion }) },
  )
}

export function listContentRevisions(id: string) {
  return request<{ revisions: ContentRevisionSummary[] }>(
    '/pages/' + encodeURIComponent(id) + '/revisions',
  )
}

export function getContentRevision(id: string, revision: number) {
  return request<{ revision: ContentRevision }>(
    '/pages/' + encodeURIComponent(id) + '/revisions/' + revision,
  )
}

export function restoreContentRevision(id: string, revision: number, expectedDraftVersion: number) {
  return request<{ page: ContentPage }>(
    '/pages/' + encodeURIComponent(id) + '/revisions/' + revision + '/restore',
    { method: 'POST', body: JSON.stringify({ expectedDraftVersion }) },
  )
}

export function retryContentDeployment() {
  return request<{ deployment: DeploymentResult }>('/deploy', { method: 'POST', body: '{}' })
}

export interface DownloadConfiguration {
  methods: import('@/components/DownloadPage/downloadMethods').DownloadMethodSource[]
  version: number
}
export const getDownloads = (id: string) => request<DownloadConfiguration>(`/pages/${id}/downloads`)
export const saveDownloads = (id: string, data: DownloadConfiguration) =>
  request<DownloadConfiguration>(`/pages/${id}/downloads`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
