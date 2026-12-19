import { db } from '../../infrastructure/supabase'
import { rows } from '../../common/db'
import { cached } from '../../common/utils/cache'
import { InvalidTransitionError } from '../../common/errors'

export type Actor = 'company' | 'candidate'

/** README §29 — used only when application_status_transitions is empty (e.g. not seeded yet). */
const FALLBACK: [string, string, Actor][] = [
  ['applied', 'under_review', 'company'], ['applied', 'rejected', 'company'],
  ['under_review', 'shortlisted', 'company'], ['under_review', 'rejected', 'company'],
  ['shortlisted', 'interview', 'company'], ['shortlisted', 'rejected', 'company'],
  ['interview', 'accepted', 'company'], ['interview', 'rejected', 'company'],
  ...(['applied', 'under_review', 'shortlisted', 'interview'] as const).map((s) => [s, 'withdrawn', 'candidate'] as [string, string, Actor]),
]

const load = () =>
  cached('app:transitions', 60_000, async () => {
    const list = rows(await db.from('application_statuses').select('code, is_terminal'))
    const t = rows(await db.from('application_status_transitions').select('from_status_code, to_status_code, allowed_actor'))
    const set = new Set((t.length ? t.map((r) => [r.from_status_code, r.to_status_code, r.allowed_actor] as [string, string, Actor]) : FALLBACK).map((r) => r.join('>')))
    return { set, codes: new Set(list.map((s) => s.code)), terminal: new Set(list.filter((s) => s.is_terminal).map((s) => s.code)) }
  })

export async function assertTransition(from: string, to: string, actor: Actor) {
  const { set } = await load()
  if (!set.has(`${from}>${to}>${actor}`)) throw new InvalidTransitionError(from, to)
}
export async function isKnownStatus(code: string) {
  return (await load()).codes.has(code)
}
export async function allowedNext(from: string, actor: Actor): Promise<string[]> {
  const { set } = await load()
  return [...set].map((k) => k.split('>')).filter(([f, , a]) => f === from && a === actor).map(([, t]) => t)
}
export async function isTerminal(code: string) {
  return (await load()).terminal.has(code)
}
