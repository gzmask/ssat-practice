import { openDB } from 'idb'
import { verbalSchema } from './verbal'
import { mathSchema } from './math'
import { z } from 'zod'
import { bySense, items } from './content'
import { initial, ratingFor, type Data } from './trainer'

const db = openDB('wordtrail', 1, {
  upgrade: (db) => {
    db.createObjectStore('practice')
  },
})
export async function load(): Promise<Data> {
  return (await (await db).get('practice', 'current')) ?? initial()
}
// One atomic snapshot includes the locked response, rotated queue and complete FSRS state.
export async function save(previous: Data, next: Data): Promise<Data> {
  const tx = (await db).transaction('practice', 'readwrite')
  const current: Data | undefined = await tx.store.get('current')
  if ((current?.revision ?? 0) !== previous.revision) {
    await tx.done
    throw new Error('Practice changed in another tab. Reload to continue from the latest answer.')
  }
  const updated = { ...next, revision: previous.revision + 1 }
  await tx.store.put(updated, 'current')
  await tx.done
  return updated
}

export function backup(data: Data) {
  return JSON.stringify({ version: 1, data })
}
const count = z.int().nonnegative()
const instant = z.iso.datetime()
const date = instant.transform((d) => new Date(d))
const sense = z.string().refine((id) => Object.hasOwn(bySense, id))
const card = z.strictObject({
  due: date,
  stability: z.number().positive(),
  difficulty: z.number().min(1).max(10),
  scheduled_days: count,
  learning_steps: count,
  reps: z.int().positive(),
  lapses: count,
  state: z.literal([1, 2, 3]),
  last_review: date,
})
const question = z.strictObject({
  itemId: z.string().refine((id) => Object.hasOwn(items, id)),
  senseId: sense.nullable(),
  order: z.array(z.string()).length(5),
})
const attempt = question.extend({
  id: z.string().regex(/^[0-9a-f]{32}$/),
  timestamp: instant,
  day: z.iso.date(),
  variant: count,
  choice: z.string().nullable(),
  correct: z.boolean(),
  guessed: z.boolean(),
  activeMs: count,
  thresholdSeconds: z.int().min(1).max(60),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable(),
  nextDue: instant.nullable(),
})
const round = z.strictObject({
  mode: z.enum(['check', 'practice', 'review', 'learn', 'free', 'analogy']),
  queue: z.array(question).min(1).max(10),
  index: count,
  revealed: z.boolean(),
  feedback: z.boolean(),
  elapsed: count,
  before: card.nullable(),
})
const format = z.strictObject({
  version: z.literal(1),
  data: z.strictObject({
    revision: count,
    verbal: verbalSchema.optional(),
    math: mathSchema.optional(),
    ratings: z.record(sense, z.enum(['unsure', 'new', 'known'])),
    cards: z.record(sense, card),
    attempts: z.array(attempt),
    settings: z.strictObject({ seconds: z.int().min(1).max(60), limit: z.int().min(5).max(15) }),
    draft: z.string().max(50000),
    paused: z.boolean(),
    round: round.nullable(),
  }),
})
function ensure(ok: unknown) {
  if (!ok) throw new Error('Inconsistent backup')
}
export function restore(json: string): Data {
  const { data: s } = format.parse(JSON.parse(json))
  const r = s.round
  for (const q of [...s.attempts, ...(r?.queue ?? [])]) {
    const item = items[q.itemId]
    ensure(item.senseId === q.senseId && item.options.every((o) => q.order.includes(o.id)))
  }
  const ids = new Set<string>()
  const history = new Map<string, typeof s.attempts>()
  for (const a of s.attempts) {
    const q = items[a.itemId]
    ensure(
      !ids.has(a.id) &&
        a.variant === q.variant &&
        (a.choice === null ? !a.guessed : a.order.includes(a.choice)) &&
        a.correct === (a.choice === q.key),
    )
    ids.add(a.id)
    if (a.rating && a.senseId) {
      ensure(a.nextDue && a.rating === ratingFor(a))
      const list = history.get(a.senseId) ?? []
      list.push(a)
      history.set(a.senseId, list)
    } else ensure(a.rating === null && a.nextDue === null)
  }
  ensure(history.size === Object.keys(s.cards).length)
  for (const [key, c] of Object.entries(s.cards)) {
    const list = history.get(key)
    ensure(
      list?.length === c.reps &&
        list.at(-1)?.nextDue === c.due.toISOString() &&
        list.at(-1)?.timestamp === c.last_review.toISOString(),
    )
  }
  if (r) {
    ensure(
      r.index <= r.queue.length &&
        new Set(r.queue.map((q) => q.senseId ?? q.itemId)).size === r.queue.length,
    )
    ensure(r.queue.every((q) => (q.senseId === null) === (r.mode === 'analogy')))
    if (r.mode === 'check') {
      ensure(!r.feedback && (!r.revealed || r.index < r.queue.length))
      r.queue.forEach((q, i) => ensure(Boolean(s.ratings[q.senseId!]) === i < r.index))
    } else {
      ensure(!r.revealed && (!r.feedback || r.index > 0))
      r.queue.slice(0, r.index).forEach((q, i) => {
        const a = s.attempts[s.attempts.length - r.index + i]
        ensure(
          a?.itemId === q.itemId &&
            a.order.every((id, j) => id === q.order[j]) &&
            Boolean(a.rating) === !['free', 'analogy'].includes(r.mode),
        )
      })
      for (const q of r.queue.slice(r.index)) {
        if (r.mode === 'review') ensure(s.cards[q.senseId!])
        if (r.mode === 'learn' || r.mode === 'practice') ensure(!s.cards[q.senseId!])
      }
      if (r.feedback && r.mode === 'review') {
        const id = r.queue[r.index - 1].senseId!
        ensure(
          r.before &&
            r.before.reps === s.cards[id].reps - 1 &&
            r.before.due.toISOString() === history.get(id)?.at(-2)?.nextDue,
        )
      } else if (r.mode !== 'free') ensure(!r.before)
    }
  } else ensure(!s.paused)
  return s
}
