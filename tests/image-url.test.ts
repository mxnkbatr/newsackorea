import { expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { isPublicIp, photoLink, readPhoto } from '@/lib/image-url'

it('fetches only https links with a name', () => {
  expect(photoLink(' https://a.example/p.jpg?w=1 ')?.href).toBe('https://a.example/p.jpg?w=1')
  for (const bad of ['http://a.example/p.jpg', 'https://127.0.0.1/p', 'https://2130706433/p', 'https://[::1]/p', 'https://a.example:8443/p', 'https://u:p@a.example/p', 'file:///c:/x', 'p.jpg', '']) expect(photoLink(bad), bad).toBeNull()
})
it('knows inside addresses, however they are written', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '255.255.255.255', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '64:ff9b::a00:1', '2002:7f00:1::', '2001:0:1::', 'x']) expect(isPublicIp(ip), ip).toBe(false)
  for (const ip of ['1.1.1.1', '151.101.1.140', '2606:4700::1111', '2001:4860:4860::8888']) expect(isPublicIp(ip), ip).toBe(true)
})
it('refuses a name that leads to this machine', async () => {
  await expect(readPhoto('https://localhost/p.jpg')).rejects.toThrow('private address')
})
