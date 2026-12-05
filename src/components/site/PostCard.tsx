import Image from 'next/image'
import Link from 'next/link'
import type { Category, Post } from '@/src/payload-types'
import { IconLink, IconPerson } from '@/src/components/icons'
import { imageAlt, imageUrl } from '@/src/lib/media'
import { StatsRow } from './StatsRow'

type Props = { post: Post; priority?: boolean; variant?: 'grid' | 'feature' | 'small' }

const firstCategory = (post: Post): Category | null => {
  const c = post.category?.[0]
  return c && typeof c === 'object' ? c : null
}

/** Flash News card: image on top, category tag, title, date. */
export function PostCard({ post, priority = false, variant = 'grid' }: Props) {
  const href = `/flash-news/${post.slug}`
  const cat = firstCategory(post)
  const author = post.author && typeof post.author === 'object' ? post.author : null
  const authorName = author ? [author.name, author.surname].filter(Boolean).join(' ') : ''
  const img = imageUrl(post.cover, variant === 'feature' ? 'hero' : 'card')
  const overlay = variant !== 'grid'

  return (
    <article className={`group relative overflow-hidden rounded-2xl bg-[#0f0f0f] border border-white/10 transition-all duration-300 hover:border-brand/40 hover:shadow-[0_8px_30px_rgba(0,0,0,0.5)] transform-gpu ${overlay ? 'h-full' : ''}`}>
      <Link href={href} className={`block overflow-hidden ${overlay ? 'absolute inset-0' : 'relative aspect-video bg-black/60'}`} aria-label={post.title}>
        {img ? (
          <>
            {/* Sfondo sfumato d'ambiente per riempire i lati senza bande nere */}
            <Image
              src={img}
              alt=""
              aria-hidden="true"
              fill
              sizes={variant === 'feature' ? '(max-width: 1024px) 100vw, 640px' : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px'}
              className="pointer-events-none object-cover blur-xl scale-125 opacity-40 brightness-75 transition duration-500 group-hover:scale-150"
            />
            {/* Foto / locandina intera senza ritagli */}
            <Image
              src={img}
              alt={imageAlt(post.cover, post.title)}
              fill
              priority={priority}
              sizes={variant === 'feature' ? '(max-width: 1024px) 100vw, 640px' : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px'}
              className="z-[1] object-contain transition duration-500 group-hover:scale-105"
            />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-brand-dark to-black" />
        )}
        {overlay && <div className="overlay absolute inset-0 z-[2]" />}
        <span className="absolute right-4 top-4 z-10 grid size-11 place-items-center rounded-full border-2 border-white bg-black/40 text-white transition group-hover:bg-brand">
          <IconLink size={18} />
        </span>
      </Link>
      <div className={overlay ? 'pointer-events-none absolute inset-x-0 bottom-0 p-5 z-[3]' : 'p-5'}>
        {cat && <span className="tag">{cat.name}</span>}
        <h3 className={`mt-2 font-medium leading-snug ${variant === 'feature' ? 'text-2xl sm:text-3xl' : 'text-lg'}`}>
          <Link href={href} className="pointer-events-auto hover:text-brand">
            {post.title}
          </Link>
        </h3>
        {author && authorName && (
          <Link
            href={`/flash-news?author=${author.id}`}
            className="pointer-events-auto mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-white/95 transition hover:border-brand hover:bg-brand/25"
          >
            <IconPerson size={13} className="text-brand shrink-0" />
            <span>{authorName}</span>
          </Link>
        )}
        {variant === 'grid' && <StatsRow date={post.publishedAt} stats={post.stats} className="mt-3" />}
      </div>
    </article>
  )
}
