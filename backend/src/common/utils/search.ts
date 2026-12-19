/** Strips characters that have meaning in PostgREST filter strings. */
export const sanitizeSearch = (q: string) => q.replace(/[,()*%\\:"'`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
export const terms = (q: string, max = 3) => sanitizeSearch(q).split(' ').filter(Boolean).slice(0, max)
