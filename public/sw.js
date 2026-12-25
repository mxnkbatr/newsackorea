/*
 * Keeps photos already seen on the phone, and shows something useful without a connection.
 * Pages always come from the network first. Editors' pages and the API are never touched.
 */
const PHOTOS = 'photos-1'
const PAGES = 'pages-1'
const OFFLINE = '/offline.html'

addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.add(new Request(OFFLINE, { cache: 'reload' }))).then(() => skipWaiting()))
})
addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== PHOTOS && k !== PAGES) await caches.delete(k)
    await registration.navigationPreload?.enable()
    await clients.claim()
  })())
})

const trim = async (name, max) => {
  const c = await caches.open(name)
  const keys = (await c.keys()).filter((r) => !r.url.endsWith(OFFLINE))
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => c.delete(k)))
}
const keep = async (name, req, res, max) => {
  try {
    await (await caches.open(name)).put(req, res)
    await trim(name, max)
  } catch { /* storage is full: the page works without it */ }
}

addEventListener('fetch', (e) => {
  const { request: req } = e
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin || /^\/(admin|api)(\/|$)/.test(url.pathname)) return
  if (url.pathname === '/_next/image') {
    e.respondWith((async () => {
      const old = await caches.match(req, { cacheName: PHOTOS })
      if (old) return old
      const res = await fetch(req)
      if (res.ok) e.waitUntil(keep(PHOTOS, req, res.clone(), 150))
      return res
    })())
  } else if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = (await e.preloadResponse) || (await fetch(req))
        if (res.ok && !res.redirected && res.type === 'basic') e.waitUntil(keep(PAGES, url.pathname, res.clone(), 30))
        return res
      } catch {
        return (await caches.match(url.pathname, { cacheName: PAGES })) || (await caches.match(OFFLINE, { cacheName: PAGES })) || Response.error()
      }
    })())
  }
})
