import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { SQLiteD1 } from './db.mjs'
import { createSiteContent } from './site-content.mjs'
import { createSiteHandler } from './site-handler.mjs'
import { onRequest, readSiteAnnouncement } from './generated/content-api.mjs'
import { render } from '../dist/server/entry-server.js'

test('production SSR shares content templates, emits portal hydration anchors, and isolates request state', async t => {
  const db = new SQLiteD1(':memory:', 'database/content-cms.sql')
  t.after(() => db.close())
  const content = createSiteContent({ db, pagesDirectory: 'src/pages' })
  const page = await content.forRoute('/modpacks/sb4')
  const rendered = await render('/modpacks/sb4', page)
  assert.equal(rendered.status, 200)
  assert.match(rendered.appHtml, /FTB石头世界4汉化下载/)
  assert.match(rendered.head, /<title>FTB石头世界4/)
  assert.match(rendered.teleports, /teleport.*anchor/)
  assert.ok(rendered.modules.includes('src/content/ContentPage.vue'))
  const missing = await render('/not-published', await content.forRoute('/not-published'))
  assert.equal(missing.status, 404)
  assert.doesNotMatch(missing.appHtml, /世界引擎/)
  const community = await render('/community', await content.forRoute('/community'))
  assert.equal(community.status, 200)
  assert.match(community.appHtml, /立即申请/)
  assert.doesNotMatch(community.head, /<title>FTB/)
})

test('announcement settings update cached banners and version popup changes', async t => {
  const db = new SQLiteD1(':memory:', 'database/content-cms.sql')
  t.after(() => db.close())
  const content = createSiteContent({ db, maxAge: 60000, readAnnouncement: readSiteAnnouncement })
  const site = createSiteHandler({
    content,
    renderer: async () => render,
    template: async () => '<html lang="zh-CN"><head><!--seo-head--></head><body><!--app-html--><!--app-teleports--></body></html>',
  })
  const token = 'announcement-admin-session'
  await db.prepare("INSERT INTO cms_sessions(token_hash, expires_at) VALUES(?, '2099-01-01')")
    .bind(createHash('sha256').update(token).digest('base64url')).run()
  const origin = 'https://site.test'
  const request = (path, { body, session = true, requestOrigin = origin } = {}) => onRequest({
    env: { CONTENT_DB: db, CONTENT_CHANGED: site.invalidate },
    params: { path: path.split('/') },
    request: new Request(origin + '/api/content/' + path, {
      method: body ? 'PUT' : 'GET',
      headers: { Origin: requestOrigin, ...(session ? { Cookie: 'cms_content_session=' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    }),
  })
  const admin = 'admin/announcement'
  const home = async () => (await site.handle(new Request(origin + '/'))).text()
  assert.match(await home(), /恐镜症汉化现已发布/)
  assert.equal((await request(admin, { session: false })).status, 401)
  const defaults = await (await request(admin)).json()
  assert.equal(defaults.link, '/map/eisoptrophobia')
  assert.equal(defaults.popup.version, 'official-account')
  assert.deepEqual(defaults.popup.locales, ['zh-CN'])
  const adminPage = await site.handle(new Request(origin + '/admin/announcement'))
  assert.equal(adminPage.status, 200)
  assert.match(await adminPage.text(), /正在连接内容管理/)

  const legacy = {
    enabled: true,
    messages: {
      'zh-CN': { body: '旧公告', action: '详情', link: '/map/eisoptrophobia' },
      'zh-TW': { body: '舊公告', action: '', link: '' },
      'en-US': { body: 'Old announcement', action: 'Details', link: 'https://example.test/news' },
    },
  }
  await db.prepare("INSERT INTO cms_settings(setting_key, setting_value) VALUES('site_announcement', ?)")
    .bind(JSON.stringify(legacy)).run()
  assert.deepEqual(await (await request(admin)).json(), {
    enabled: true,
    link: '/map/eisoptrophobia',
    messages: {
      'zh-CN': { body: '旧公告' },
      'zh-TW': { body: '舊公告' },
      'en-US': { body: 'Old announcement' },
    },
    popup: defaults.popup,
  })

  const announcement = {
    enabled: true,
    link: '/community#join',
    messages: {
      'zh-CN': { body: '最新公告 $&' },
      'zh-TW': { body: '最新消息' },
      'en-US': { body: 'Latest news' },
    },
  }
  assert.equal((await request(admin, { body: announcement, session: false })).status, 401)
  assert.equal((await request(admin, { body: announcement, requestOrigin: 'https://other.test' })).status, 403)
  const invalid = { ...announcement, link: '//example.test/news' }
  assert.equal((await request(admin, { body: invalid })).status, 400)
  assert.equal((await request(admin, { body: announcement })).status, 200)

  const html = await home()
  assert.match(html, /最新公告 \$&amp;/)
  assert.match(html, /href="\/community#join"[^>]*><span>查看<\/span>/)
  const state = JSON.parse(html.match(/id="vmct-content" type="application\/json">([^<]+)/)[1])
  assert.deepEqual(state.announcement, { ...announcement, popup: defaults.popup })
  const english = await render('/', state, 'en-US')
  assert.match(english.appHtml, /Latest news/)
  assert.match(english.appHtml, /href="\/community#join"[^>]*><span>View<\/span>/)
  const traditional = await render('/', state, 'zh-TW')
  assert.match(traditional.appHtml, /最新消息/)
  assert.match(traditional.appHtml, /href="\/community#join"[^>]*><span>檢視<\/span>/)
  const publicResponse = await request('announcement', { session: false })
  assert.equal(publicResponse.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await publicResponse.json(), { ...announcement, popup: defaults.popup })

  assert.equal((await request(admin, { body: { ...announcement, link: '' } })).status, 200)
  assert.doesNotMatch(await home(), /class="site-announcement-link /)
  assert.equal((await request(admin, { body: { ...announcement, enabled: false } })).status, 200)
  assert.doesNotMatch(await home(), /class="site-announcement /)

  const popup = {
    enabled: true,
    locales: ['en-US'],
    title: 'Latest release',
    body: '**Release notes**',
    buttons: [{ text: 'Read more', link: '/community#join' }, { text: 'Close', link: '' }],
  }
  const invalidPopup = { ...popup, buttons: [{ text: 'Link', link: '//example.test' }] }
  assert.equal((await request(admin, { body: { ...announcement, popup: invalidPopup } })).status, 400)
  assert.equal((await request(admin, { body: { ...announcement, popup: { ...popup, locales: [] } } })).status, 400)
  const saved = await (await request(admin, { body: { ...announcement, popup } })).json()
  assert.notEqual(saved.popup.version, defaults.popup.version)
  assert.deepEqual(saved.popup, { ...popup, version: saved.popup.version })
  assert.deepEqual(await (await request('announcement', { session: false })).json(), saved)
  const popupHtml = await home()
  assert.doesNotMatch(popupHtml, /class="entry-announcement-popup /)
  assert.match(popupHtml, /"title":"Latest release"/)

  const bannerOnly = await (await request(admin, { body: { ...announcement, link: '' } })).json()
  assert.deepEqual(bannerOnly.popup, saved.popup)
  const unchanged = await (await request(admin, { body: { ...announcement, popup } })).json()
  assert.equal(unchanged.popup.version, saved.popup.version)
  const republished = await (await request(admin, { body: { ...saved, republishPopup: true } })).json()
  assert.notEqual(republished.popup.version, saved.popup.version)
  const disabled = await (await request(admin, { body: {
    ...republished, popup: { ...republished.popup, enabled: false },
  } })).json()
  assert.equal(disabled.popup.enabled, false)
  assert.equal(disabled.popup.version, republished.popup.version)
  assert.deepEqual(await (await request('announcement', { session: false })).json(), disabled)
})
