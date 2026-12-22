export function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value))
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

/** `institute.status_changed` → `Institute Status Changed` */
export function readable(value: string) {
  return value.replace(/[._]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
}

export function formatPrice(value: number | string) {
  return `$${Number(value).toFixed(2)}`
}

export function initials(name: string | undefined) {
  return (name ?? '').split(' ').filter(Boolean).map(part => part[0]).slice(0, 2).join('').toUpperCase()
}
