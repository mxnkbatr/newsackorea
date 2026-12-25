import Image from 'next/image'
import Link from 'next/link'
import { categoryLabel } from '@/lib/config'
import { isSafeImage } from '@/lib/body'
import { short } from '@/lib/time'
import type { ArticleCard } from '@/lib/types'
import { Mark } from './Mark'

type Heading = 'h2' | 'h3'

/** Every story without a photo shows its own part of the red smoke */
const smoke = (id: number) => ({ backgroundPosition: `${(id * 37) % 100}% ${(id * 61) % 100}%` })

export function Photo({ story, sizes, eager }: { story: ArticleCard; sizes: string; eager?: boolean }) {
  return (
    <span className={isSafeImage(story.cover_url) ? 'photo' : 'photo is-plain'} style={isSafeImage(story.cover_url) ? undefined : smoke(story.id)}>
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
    <Link href={`/news/${story.id}`} transitionTypes={['push']} className="over">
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
    <Link href={`/news/${story.id}`} transitionTypes={['push']} className="row">
      <Photo story={story} sizes={summary ? '(max-width: 760px) 80px, 216px' : '(max-width: 760px) 80px, 120px'} />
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
export function Card({ story, summary, lead, as: H = 'h3' }: { story: ArticleCard; summary?: boolean; lead?: boolean; as?: Heading }) {
  return (
    <Link href={`/news/${story.id}`} transitionTypes={['push']} className="card" data-lead={lead || undefined}>
      <Photo story={story} sizes={lead ? '(max-width: 760px) 100vw, 420px' : summary ? '(max-width: 760px) 80px, 420px' : '(max-width: 760px) 72vw, 310px'} />
      <span className="card-text">
        <span className="tag">{categoryLabel(story.category)}</span>
        <H>{story.title}</H>
        {summary && story.summary && <span className="sum">{story.summary}</span>}
        <Time story={story} />
      </span>
    </Link>
  )
}
