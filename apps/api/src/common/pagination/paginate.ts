import { BadRequestException } from '@nestjs/common'
import type { Paginated } from '@school/shared'

type SortOrder = 'asc' | 'desc'

export async function paginate<T>(
  query: { page: number; pageSize: number },
  count: () => Promise<number>,
  find: (window: { skip: number; take: number }) => Promise<T[]>,
): Promise<Paginated<T>> {
  const { page, pageSize } = query
  const [total, items] = await Promise.all([count(), find({ skip: (page - 1) * pageSize, take: pageSize })])
  return { items, total, page, pageSize }
}

/** Turns `name:desc` into a Prisma orderBy, allowing only listed fields. The id tie-breaker keeps pages stable. */
export function parseSort<F extends string>(sort: string | undefined, allowed: readonly F[], fallback: Partial<Record<F, SortOrder>>[]) {
  const tieBreaker = { id: 'asc' as const }
  if (!sort) return [...fallback, tieBreaker]
  const [field, order] = sort.split(':') as [F, SortOrder]
  if (!allowed.includes(field)) throw new BadRequestException(`Cannot sort by "${field}". Allowed: ${allowed.join(', ')}`)
  return [{ [field]: order } as Partial<Record<F, SortOrder>>, tieBreaker]
}

export function containsText(search: string | undefined) {
  const term = search?.trim()
  return term ? { contains: term, mode: 'insensitive' as const } : undefined
}
