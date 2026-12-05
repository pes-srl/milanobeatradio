import { cache } from 'react'
import type { CollectionSlug, Where } from 'payload'
import { payloadClient } from './payload'

const live = { _status: { equals: 'published' } } as const

/**
 * One document by slug. With `draft` (the admin "Anteprima" button, via Next draft mode)
 * the newest version is returned instead of the published one, so an editor can see an
 * unpublished piece before it goes out. Access is overridden because the request comes
 * from the public site (no Payload session) and `Users.read` requires authentication,
 * while published visibility is enforced by the `live` filter when `draft` is false.
 */
async function bySlug<T extends CollectionSlug>(collection: T, slug: string, draft: boolean) {
  const payload = await payloadClient()
  const where: Where = draft ? { slug: { equals: slug } } : { and: [live, { slug: { equals: slug } }] }
  const res = await payload.find({ collection, where, limit: 1, depth: 2, draft, overrideAccess: true })
  return res.docs[0] ?? null
}

/**
 * Slugs of every published document in a collection, for `generateStaticParams`:
 * the detail pages are pre-rendered at build time and served from the CDN.
 */
export const getPublishedSlugs = cache(async (collection: 'posts' | 'events' | 'podcasts') => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection,
    where: live,
    limit: 1000,
    depth: 0,
    pagination: false,
    select: { slug: true },
  })
  return res.docs.map((d) => d.slug).filter((s): s is string => typeof s === 'string' && s.length > 0)
})

export const getSite = cache(async () => {
  const payload = await payloadClient()
  return payload.findGlobal({ slug: 'site', depth: 1 })
})

export async function getPosts(opts: { limit?: number; page?: number; category?: string; tag?: string; author?: number } = {}) {
  const payload = await payloadClient()
  const where: Where = { and: [live] }
  if (opts.category) where.and!.push({ 'category.slug': { equals: opts.category } })
  if (opts.tag) where.and!.push({ 'tags.slug': { equals: opts.tag } })
  if (opts.author) where.and!.push({ author: { equals: opts.author } })
  return payload.find({ collection: 'posts', where, sort: '-publishedAt', limit: opts.limit ?? 12, page: opts.page ?? 1, depth: 1 })
}

export const getAuthorName = cache(async (id: number): Promise<string | undefined> => {
  const payload = await payloadClient()
  try {
    const user = await payload.findByID({
      collection: 'users',
      id,
      depth: 0,
      select: { name: true, surname: true },
      overrideAccess: true,
    })
    const fullName = [user.name, user.surname].filter(Boolean).join(' ')
    return fullName || undefined
  } catch {
    return undefined
  }
})

export const getPost = cache(async (slug: string, draft = false) => {
  return bySlug('posts', slug, draft)
})

export async function getEvents(opts: { upcoming?: boolean; past?: boolean; limit?: number; minCount?: number; page?: number } = {}) {
  const payload = await payloadClient()
  const cutoff = new Date(Date.now() - 12 * 3600_000).toISOString()

  if (opts.upcoming) {
    const upcomingWhere: Where = {
      and: [
        live,
        { startDate: { greater_than_equal: cutoff } },
      ],
    }
    const res = await payload.find({
      collection: 'events',
      where: upcomingWhere,
      sort: 'startDate',
      limit: opts.limit ?? 20,
      page: opts.page ?? 1,
      depth: 1,
    })

    const min = opts.minCount ?? 0
    const maxLimit = opts.limit ?? 20
    if (min > 0 && res.docs.length < min && (opts.page ?? 1) === 1) {
      const allRecent = await payload.find({
        collection: 'events',
        where: { and: [live] },
        sort: '-startDate',
        limit: maxLimit,
        depth: 1,
      })
      const seenIds = new Set(res.docs.map((d) => d.id))
      for (const doc of allRecent.docs) {
        if (!seenIds.has(doc.id) && res.docs.length < maxLimit) {
          seenIds.add(doc.id)
          res.docs.push(doc)
        }
      }
    }
    if (opts.limit && res.docs.length > opts.limit) {
      res.docs = res.docs.slice(0, opts.limit)
    }
    return res
  }

  if (opts.past) {
    const pastWhere: Where = {
      and: [
        live,
        { startDate: { less_than: cutoff } },
      ],
    }
    return payload.find({
      collection: 'events',
      where: pastWhere,
      sort: '-startDate',
      limit: opts.limit ?? 20,
      page: opts.page ?? 1,
      depth: 1,
    })
  }

  const where: Where = { and: [live] }
  return payload.find({ collection: 'events', where, sort: 'startDate', limit: opts.limit ?? 50, page: opts.page ?? 1, depth: 1 })
}

export const getEvent = cache(async (slug: string, draft = false) => {
  return bySlug('events', slug, draft)
})

export async function getPodcasts(opts: { filter?: string; limit?: number; page?: number } = {}) {
  const payload = await payloadClient()
  const where: Where = { and: [live] }
  if (opts.filter) where.and!.push({ 'filters.slug': { equals: opts.filter } })
  return payload.find({ collection: 'podcasts', where, sort: '-publishedAt', limit: opts.limit ?? 12, page: opts.page ?? 1, depth: 1 })
}

export const getPodcast = cache(async (slug: string, draft = false) => {
  return bySlug('podcasts', slug, draft)
})

export const getShows = cache(async () => {
  const payload = await payloadClient()
  return payload.find({ collection: 'shows', where: live, sort: 'title', limit: 50, depth: 1 })
})

export const getShow = cache(async (slug: string, draft = false) => {
  return bySlug('shows', slug, draft)
})

export const getStaff = cache(async () => {
  const payload = await payloadClient()
  return payload.find({ collection: 'staff', where: live, sort: 'createdAt', limit: 50, depth: 1 })
})

export const getStaffMember = cache(async (slug: string, draft = false) => {
  return bySlug('staff', slug, draft)
})

export const getPartners = cache(async () => {
  const payload = await payloadClient()
  return payload.find({ collection: 'partners', where: { and: [live, { active: { equals: true } }] }, sort: '_order', limit: 50, depth: 1 })
})

export const getPage = cache(async (slug: string, draft = false) => {
  return bySlug('pages', slug, draft)
})

export const getMediaByFilename = cache(async (filename: string) => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'media',
    where: {
      or: [
        { filename: { equals: filename } },
        { legacyUrl: { contains: filename } },
      ],
    },
    limit: 1,
    depth: 1,
  })
  return res.docs[0] ?? null
})
