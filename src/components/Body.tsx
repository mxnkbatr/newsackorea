import Image from 'next/image'
import { parseBody } from '@/lib/body'

export function Body({ text }: { text: string }) {
  return (
    <div className="body">
      {parseBody(text).map((b, i) => {
        if (b.type === 'h2') return <h2 key={i}>{b.text}</h2>
        if (b.type === 'quote') return <blockquote key={i}>{b.text}</blockquote>
        if (b.type === 'image')
          return (
            <figure key={i}>
              <Image src={b.url} alt={b.caption} width={1280} height={853} sizes="(max-width: 760px) 100vw, 700px" />
              {b.caption && <figcaption>{b.caption}</figcaption>}
            </figure>
          )
        if (b.type === 'youtube')
          return (
            <div key={i} className="video">
              <iframe src={`https://www.youtube-nocookie.com/embed/${b.id}`} title="YouTube 영상" loading="lazy" allowFullScreen allow="encrypted-media; picture-in-picture" />
            </div>
          )
        return <p key={i}>{b.text}</p>
      })}
    </div>
  )
}
