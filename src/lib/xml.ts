/** Also drops control characters, which are illegal in XML and would break the whole feed. */
export const xml = (s: string) =>
  s
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`)

export const xmlResponse = (body: string, type = 'application/xml') =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { 'Content-Type': `${type}; charset=utf-8` } })
