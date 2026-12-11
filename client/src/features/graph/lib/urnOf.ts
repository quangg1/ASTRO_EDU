import { parseUrn, type UrnKind } from '@galaxies/contracts'

/** URN an toàn cho UI: id rỗng / sai định dạng → null (RelatedRail khi đó không hiện gì), không throw. */
export function urnOf(kind: UrnKind, id: string | null | undefined): string | null {
  const v = String(id ?? '').trim()
  if (!v) return null
  return parseUrn(`${kind}:${v}`)?.urn ?? null
}

export const lpLessonUrn = (lessonId: string | null | undefined) => (lessonId ? urnOf('lesson', `lp:${lessonId}`) : null)
export const courseLessonUrn = (courseSlug: string, lessonSlug: string) =>
  courseSlug && lessonSlug ? urnOf('lesson', `course:${courseSlug}/${lessonSlug}`) : null
