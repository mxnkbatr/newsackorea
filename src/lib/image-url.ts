import 'server-only'
import { lookup as resolve } from 'node:dns'
import https from 'node:https'
import { BlockList, isIP } from 'node:net'
import sharp from 'sharp'

const MAX = 15_000_000

/** This machine, home and office networks, cloud metadata: an editor's link must never reach them. */
const inside = new BlockList()
for (const [ip, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]] as const) inside.addSubnet(ip, bits)
/** Public IPv6 is 2000::/3; the tunnels in it (Teredo, 6to4) can carry a private IPv4 */
const outside6 = new BlockList()
outside6.addSubnet('2000::', 3, 'ipv6')
const tunnel6 = new BlockList()
tunnel6.addSubnet('2001::', 32, 'ipv6')
tunnel6.addSubnet('2002::', 16, 'ipv6')

export const isPublicIp = (ip: string) =>
  isIP(ip) === 4 ? !inside.check(ip) : isIP(ip) === 6 && outside6.check(ip, 'ipv6') && !tunnel6.check(ip, 'ipv6')

/** The link when it may be fetched: https, the usual port, a name rather than a number */
export function photoLink(raw: string): URL | null {
  try {
    const u = new URL(raw.trim())
    return u.protocol === 'https:' && !u.port && !u.username && !u.password && !isIP(u.hostname.replace(/^\[|\]$/g, '')) ? u : null
  } catch {
    return null
  }
}

type Got = { next: string } | { bytes: Buffer }
const get = (url: URL, signal: AbortSignal) =>
  new Promise<Got>((ok, no) => {
    const req = https.get(url, {
      signal,
      agent: false,
      headers: { accept: 'image/avif,image/webp,image/*', 'user-agent': 'Mozilla/5.0 (compatible; photo-import)' },
      // Checked at the moment of connecting, so a name cannot change its address after the check
      lookup: (host, opts, cb) =>
        resolve(host, { ...opts, all: true }, (e, list) => {
          if (e) return cb(e, '', 0)
          if (!list.length || !list.every((a) => isPublicIp(a.address))) return cb(new Error('private address'), '', 0)
          if (opts.all) (cb as unknown as (e: null, l: typeof list) => void)(null, list)
          else cb(null, list[0].address, list[0].family)
        }),
    }, (res) => {
      const code = res.statusCode ?? 0
      if (code >= 300 && code < 400 && res.headers.location) {
        res.destroy()
        return ok({ next: new URL(res.headers.location, url).href })
      }
      if (code !== 200) {
        res.destroy()
        return no(new Error(`status ${code}`))
      }
      const parts: Buffer[] = []
      let size = 0
      res.on('data', (b: Buffer) => {
        size += b.length
        if (size > MAX) res.destroy(new Error('too big'))
        else parts.push(b)
      })
      res.on('end', () => ok({ bytes: Buffer.concat(parts) }))
      res.on('error', no)
    })
    req.on('error', no)
  })

/** Reads a photo from a link and redraws it as a JPEG of the desk's usual size, so nothing but a picture is ever stored. */
export async function readPhoto(raw: string): Promise<Uint8Array> {
  const signal = AbortSignal.timeout(20_000)
  let link = raw
  for (let hop = 0; hop < 5; hop++) {
    const url = photoLink(link)
    if (!url) throw new Error('link not allowed')
    const got = await get(url, signal)
    if ('next' in got) link = got.next
    else {
      const img = sharp(got.bytes, { limitInputPixels: 60_000_000 })
      const { format } = await img.metadata()
      if (!['jpeg', 'png', 'webp', 'heif', 'gif'].includes(format ?? '')) throw new Error('not a photo')
      return new Uint8Array(await img.rotate().resize(2000, 2000, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).jpeg({ quality: 86, mozjpeg: true }).toBuffer())
    }
  }
  throw new Error('too many redirects')
}
