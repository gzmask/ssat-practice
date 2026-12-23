import type { VerbalState } from './verbal'
import type { MathState } from './math'
import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs'
import { analogies, bySense, items, senses, type Item } from './content'

export type Level = 'unsure' | 'new' | 'known'
export type Mode = 'check' | 'practice' | 'learn' | 'review' | 'free' | 'analogy'
export interface Question {
  itemId: string
  senseId: string | null
  order: string[]
}
export interface Attempt extends Question {
  id: string
  timestamp: string
  day: string
  variant: number
  choice: string | null
  correct: boolean
  guessed: boolean
  activeMs: number
  thresholdSeconds: number
  rating: 1 | 2 | 3 | null
  nextDue: string | null
}
export interface Round {
  mode: Mode
  queue: Question[]
  index: number
  revealed: boolean
  feedback: boolean
  elapsed: number
  before: Card | null
}
export interface Data {
  verbal?: VerbalState
  math?: MathState
  revision: number
  ratings: Record<string, Level>
  cards: Record<string, Card>
  attempts: Attempt[]
  settings: { seconds: number; limit: number }
  draft: string
  round: Round | null
  paused: boolean
}

export function initial(): Data {
  return {
    revision: 0,
    ratings: {},
    cards: {},
    attempts: [],
    settings: { seconds: 8, limit: 15 },
    draft: '',
    round: null,
    paused: false,
  }
}
const scheduler = fsrs()
export function localDay(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
function nextDay(day: string) {
  const date = new Date(day + 'T12:00:00')
  date.setDate(date.getDate() + 1)
  return localDay(date)
}

export class ActiveClock {
  private since: number | null
  constructor(
    private elapsed = 0,
    now = performance.now(),
  ) {
    this.since = now
  }
  read(now = performance.now()) {
    return Math.round(this.elapsed + (this.since === null ? 0 : Math.max(0, now - this.since)))
  }
  pause(now = performance.now()) {
    this.elapsed = this.read(now)
    this.since = null
  }
  resume(now = performance.now()) {
    this.since ??= now
  }
}
export function shuffle<T>(source: T[], random: () => number) {
  const result = [...source]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function due(s: Data, now = Date.now()) {
  return Object.keys(s.cards)
    .filter((k) => +s.cards[k].due <= now)
    .sort((a, b) => +s.cards[a].due - +s.cards[b].due)
}
export function allowance(s: Data) {
  const seen = new Set<string>()
  let remaining = s.settings.limit
  const today = localDay()
  for (const a of s.attempts)
    if (a.senseId && a.rating && !seen.has(a.senseId)) {
      seen.add(a.senseId)
      if (a.day === today) remaining--
    }
  return Math.max(0, Math.min(remaining, senses.length - seen.size))
}
const priority = { unsure: 0, new: 1, known: 2 }
export function begin(s: Data, mode: Mode, random = Math.random, focus?: string[]): Data {
  const previous = new Map(s.attempts.map((a) => [a.senseId ?? a.itemId, a]))
  const ids = senses.map((w) => w.id)
  const mix = (list: string[]) => shuffle(list, random)
  const fresh = (list: string[]) =>
    mix(list.filter((k) => !s.cards[k])).sort(
      (a, b) => (priority[s.ratings[a]] ?? 3) - (priority[s.ratings[b]] ?? 3),
    )
  function select(): string[] {
    switch (mode) {
      case 'check':
        return mix(ids.filter((k) => !s.ratings[k]))
          .sort((a, b) => Number(!!s.cards[a]) - Number(!!s.cards[b]))
          .slice(0, 10)
      case 'practice':
        return fresh(s.round?.queue.map((q) => q.senseId!) ?? []).slice(
          0,
          Math.min(5, allowance(s)),
        )
      case 'learn':
        return fresh(ids).slice(0, Math.min(10, allowance(s)))
      case 'review':
        return due(s).slice(0, 10)
      case 'free':
        return mix(focus ?? (Object.keys(s.cards).length ? Object.keys(s.cards) : ids)).slice(0, 10)
      case 'analogy': {
        const rank = (id: string) => {
          const last = previous.get(id)
          return !last ? 0 : last.correct && !last.guessed ? 2 : 1
        }
        return mix(analogies.map((a) => a.id))
          .sort((a, b) => rank(a) - rank(b))
          .slice(0, 10)
      }
    }
  }
  const queue = select().map((id) => {
    const last = previous.get(id)
    const item: Item = bySense[id]?.variants[last?.variant === 0 ? 1 : 0] ?? items[id]
    return { itemId: item.id, senseId: item.senseId, order: mix(item.options.map((o) => o.id)) }
  })
  if (!queue.length) return s
  return {
    ...s,
    paused: false,
    round: { mode, queue, index: 0, revealed: false, feedback: false, elapsed: 0, before: null },
  }
}
export function current(s: Data): Item {
  const r = s.round!
  return items[r.queue[r.index - Number(r.feedback)].itemId]
}
export function reveal(s: Data): Data {
  const r = s.round!
  return { ...s, round: { ...r, revealed: true } }
}
export function gradeSelf(s: Data, level: Level): Data {
  const r = s.round!
  if (!r.revealed || r.mode !== 'check') return s
  return {
    ...s,
    ratings: { ...s.ratings, [current(s).senseId!]: level },
    round: { ...r, revealed: false, index: r.index + 1 },
  }
}
export function ratingFor(a: Attempt) {
  return !a.correct
    ? Rating.Again
    : a.guessed || a.activeMs > a.thresholdSeconds * 1000
      ? Rating.Hard
      : Rating.Good
}
function commitResponse(s: Data, round: Round, a: Attempt, attempts: Attempt[]): Data {
  let cards = s.cards
  if (a.senseId && round.mode !== 'free') {
    const now = new Date(a.timestamp)
    const rating = ratingFor(a)
    const { card } = scheduler.next(round.before ?? createEmptyCard(now), now, rating)
    cards = { ...cards, [a.senseId]: card }
    a = { ...a, rating, nextDue: card.due.toISOString() }
  }
  return { ...s, round, cards, attempts: [...attempts, a] }
}
export function respond(s: Data, choice: string | null, activeMs: number): Data {
  const r = s.round
  if (!r || r.feedback || r.index >= r.queue.length || r.mode === 'check') return s
  const q = r.queue[r.index]
  if (choice !== null && !q.order.includes(choice)) return s
  const item = items[q.itemId]
  const now = new Date()
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, '0'),
  ).join('')
  const a: Attempt = {
    ...q,
    id,
    timestamp: now.toISOString(),
    day: localDay(now),
    variant: item.variant,
    choice,
    correct: item.key === choice,
    guessed: false,
    activeMs,
    thresholdSeconds: s.settings.seconds,
    rating: null,
    nextDue: null,
  }
  const round = {
    ...r,
    index: r.index + 1,
    elapsed: 0,
    feedback: true,
    before: q.senseId ? (s.cards[q.senseId] ?? null) : null,
  }
  return commitResponse(s, round, a, s.attempts)
}
export function guess(s: Data): Data {
  const a = s.attempts.at(-1)
  if (!s.round?.feedback || !a?.choice) return s
  // Regrade the original exposure, never a second repetition.
  return commitResponse(s, s.round, { ...a, guessed: !a.guessed }, s.attempts.slice(0, -1))
}
export function advance(s: Data): Data {
  return s.round?.feedback ? { ...s, round: { ...s.round, feedback: false, before: null } } : s
}
export function stats(s: Data) {
  const first = new Map<string, Attempt>()
  const retests = new Map<string, Attempt>()
  const pairs = new Map<string, { term: string; choice: string; count: number }>()
  const times: number[] = []
  for (const a of s.attempts) {
    if (a.senseId && !a.rating) continue
    const id = a.senseId ?? a.itemId
    const original = first.get(id)
    if (!original) first.set(id, a)
    else if (a.senseId && !retests.has(id) && a.day === nextDay(original.day)) retests.set(id, a)
    if (a.correct) times.push(a.activeMs)
    else if (a.choice && a.senseId) {
      const key = id + ':' + a.choice
      const choice = items[a.itemId].options.find((o) => o.id === a.choice)!.text
      pairs.set(key, { term: bySense[id].lemma, choice, count: (pairs.get(key)?.count ?? 0) + 1 })
    }
  }
  times.sort((a, b) => a - b)
  const mid = Math.floor(times.length / 2)
  const score = (list: Attempt[]) => [list.filter((a) => a.correct).length, list.length] as const
  return {
    synonyms: score([...first.values()].filter((a) => a.senseId)),
    analogies: score([...first.values()].filter((a) => !a.senseId)),
    recall: score([...retests.values()]),
    median: times.length ? (times[mid] + times[Math.floor((times.length - 1) / 2)]) / 2 : null,
    pairs: [...pairs.values()].sort((a, b) => b.count - a.count).slice(0, 5),
  }
}
