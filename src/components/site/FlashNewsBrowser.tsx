'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { Post } from '@/src/payload-types'
import { IconPerson } from '@/src/components/icons'
import { FlashNewsGrid } from './FlashNewsGrid'
import { loadMorePosts } from '@/src/lib/actions'

type Props = {
  initialPosts: Post[]
  initialHasNextPage: boolean
}

type FilterResult = {
  key: string
  authorName?: string
  docs: Post[]
  hasNextPage: boolean
}

/**
 * The City News archive. The page itself is static (served from the CDN), so `?tag=` and
 * `?author=` filters are resolved here on the client: without filters it shows the pre-rendered
 * list, with filters it fetches the first matching page through the same server action the "Altro" button uses.
 */
export function FlashNewsBrowser({ initialPosts, initialHasNextPage }: Props) {
  const searchParams = useSearchParams()
  const tag = searchParams.get('tag') || undefined
  const authorParam = searchParams.get('author')
  const authorId = authorParam && /^\d+$/.test(authorParam) ? Number(authorParam) : undefined
  const hasFilter = Boolean(tag || authorId)
  const filterKey = `${tag ?? ''}:${authorId ?? ''}`
  const [result, setResult] = useState<FilterResult | null>(null)

  useEffect(() => {
    if (!hasFilter) return
    let cancelled = false
    loadMorePosts(1, tag, authorId)
      .then((res) => {
        if (!cancelled) {
          setResult({
            key: filterKey,
            authorName: res.authorName,
            docs: res.docs,
            hasNextPage: res.hasNextPage,
          })
        }
      })
      .catch((err) => {
        console.error('Errore nel caricamento delle notizie:', err)
        if (!cancelled) setResult({ key: filterKey, docs: [], hasNextPage: false })
      })
    return () => {
      cancelled = true
    }
  }, [hasFilter, filterKey, tag, authorId])

  const loaded = hasFilter
    ? result?.key === filterKey
      ? result
      : null
    : { key: '', authorName: undefined, docs: initialPosts, hasNextPage: initialHasNextPage }

  return (
    <>
      {/* Active filter banner */}
      {hasFilter && (
        <div className="mb-8 flex flex-wrap items-center gap-3">
          {authorId && (
            <>
              <span className="text-sm font-semibold text-white/60">Articoli di:</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand bg-brand/10 px-4 py-1.5 text-sm font-bold text-brand">
                <IconPerson size={15} />
                <span>{loaded?.authorName ?? 'Editor'}</span>
              </span>
            </>
          )}
          {tag && (
            <>
              <span className="text-sm font-semibold text-white/60">Stai visualizzando il tag:</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand bg-brand/10 px-4 py-1.5 text-sm font-bold text-brand">
                #{tag}
              </span>
            </>
          )}
          <Link
            href="/flash-news"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-sm font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            × Tutti gli articoli
          </Link>
        </div>
      )}

      {!loaded ? (
        <div className="flex justify-center py-20" role="status" aria-label="Caricamento">
          <span className="size-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
        </div>
      ) : loaded.docs.length > 0 ? (
        <FlashNewsGrid
          key={filterKey || 'all'}
          initialPosts={loaded.docs}
          initialHasNextPage={loaded.hasNextPage}
          tag={tag}
          authorId={authorId}
        />
      ) : (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <p className="text-lg font-semibold text-white/60">
            Nessun articolo trovato
            {loaded.authorName ? ` per "${loaded.authorName}"` : authorId ? ' per questo autore' : ''}
            {tag ? ` con il tag "#${tag}"` : ''}.
          </p>
          {hasFilter && (
            <Link
              href="/flash-news"
              className="inline-flex items-center gap-2 rounded-xl border border-brand/40 bg-brand/10 px-5 py-2.5 text-sm font-bold text-brand transition hover:bg-brand hover:text-white"
            >
              ← Vedi tutti gli articoli
            </Link>
          )}
        </div>
      )}
    </>
  )
}
