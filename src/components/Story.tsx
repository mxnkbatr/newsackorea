import Image from 'next/image'
import Link from 'next/link'
import { categoryLabel } from '@/lib/config'
import { isSafeImage } from '@/lib/body'
import { short } from '@/lib/time'
import type { ArticleCard } from '@/lib/types'
import { Mark } from './Mark'

type Heading = 'h2' | 'h3'

export function Photo({ story, sizes, eager }: { story: ArticleCard; sizes: string; eager?: boolean }) {
  return (
    <span className={isSafeImage(story.cover_url) ? 'photo' : 'photo is-plain'}>
      {isSafeImage(story.cover_url) ? (
        <Image src={story.cover_url} alt="" fill sizes={sizes} fetchPriority={eager ? 'high' : undefined} />
      ) : (
        <Mark className="photo-none" />
      )}
    </span>
  )
}

const Time = ({ story }: { story: ArticleCard }) =>
  story.published_at ? <time dateTime={story.published_at}>{short(story.published_at)}</time> : null

/** Headline on the photo: hot three, the big "latest" story */
export function Over({ story, sizes, summary, as: H = 'h3' }: { story: ArticleCard; sizes: string; summary?: boolean; as?: Heading }) {
  return (
    <Link href={`/news/${story.id}`} className="over">
      <Photo story={story} sizes={sizes} />
      <span className="over-text">
        <span className="tag">{categoryLabel(story.category)}</span>
        <H>{story.title}</H>
        {summary && story.summary ? <span className="sum">{story.summary}</span> : <Time story={story} />}
      </span>
    </Link>
  )
}

/** Small photo beside the headline */
export function Row({ story, summary }: { story: ArticleCard; summary?: boolean }) {
  return (
    <Link href={`/news/${story.id}`} className="row">
      <Photo story={story} sizes={summary ? '(max-width: 760px) 76px, 216px' : '112px'} />
      <span className="row-text">
        <span className="tag">{categoryLabel(story.category)}</span>
        <h3>{story.title}</h3>
        {summary && story.summary && <span className="sum">{story.summary}</span>}
        <Time story={story} />
      </span>
    </Link>
  )
}

/** Photo on top, words under it */
export function Card({ story, summary, as: H = 'h3' }: { story: ArticleCard; summary?: boolean; as?: Heading }) {
  return (
    <Link href={`/news/${story.id}`} className="card">
      <Photo story={story} sizes={summary ? '(max-width: 760px) 50vw, 420px' : '(max-width: 760px) 66vw, 310px'} />
      <span className="card-text">
        <span className="tag">{categoryLabel(story.category)}</span>
        <H>{story.title}</H>
        {summary && story.summary && <span className="sum">{story.summary}</span>}
        <Time story={story} />
      </span>
    </Link>
  )
}
