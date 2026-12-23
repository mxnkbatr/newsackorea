/**
 * Story text is plain text with a few line markers, so nothing an editor pastes can become HTML:
 *   ## 소제목        subheading
 *   ![캡션](주소)     photo
 *   > 인용           quote
 *   a YouTube link alone on a line → player
 */
export type Block =
  | { type: 'p' | 'h2' | 'quote'; text: string }
  | { type: 'image'; url: string; caption: string }
  | { type: 'youtube'; id: string }

const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/
const YOUTUBE = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^\s]*&)?v=|shorts\/)|youtu\.be\/)([\w-]{11})(?:[?&#]\S*)?$/

const MEDIA = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`

/** Photos come from this site's own storage only: nothing hot-linked from other people's servers. */
export const isSafeImage = (url: string) =>
  url.startsWith(MEDIA) ? /^[\w./-]+$/.test(url.slice(MEDIA.length)) && !url.includes('..') : /^\/local-media\/[\w-]+\.\w+$/.test(url)

export function parseBody(body: string): Block[] {
  const out: Block[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) out.push({ type: 'p', text: para.join('\n') })
    para = []
  }
  for (const raw of body.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim()
    const image = IMAGE.exec(line)
    const video = YOUTUBE.exec(line)
    if (!line) flush()
    else if (image && isSafeImage(image[2])) {
      flush()
      out.push({ type: 'image', url: image[2], caption: image[1] })
    } else if (video) {
      flush()
      out.push({ type: 'youtube', id: video[1] })
    } else if (line.startsWith('## ')) {
      flush()
      out.push({ type: 'h2', text: line.slice(3).trim() })
    } else if (line.startsWith('> ')) {
      flush()
      out.push({ type: 'quote', text: line.slice(2).trim() })
    } else para.push(line)
  }
  flush()
  return out
}
