import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { analogies, senses, items } from '../src/content'
import {
  initial,
  begin,
  gradeSelf,
  respond,
  guess,
  advance,
  current,
  due,
  stats,
  localDay,
  ActiveClock,
  allowance,
  reveal,
  type Data,
} from '../src/trainer'
import { backup, restore, save, load } from '../src/store'

const expected =
  'acclaim affluent allege aloof ambition appease appraise arrogant asset audacious augment banter belligerent cache chronic clarify console contrite crude deception demolition descendant devious devout discern dilute docile endorse epoch equilibrium evade exemplify expenditure extravagant facilitate fastidious fortify foster gesture hinder hoard ignorant immune impeccable impostor impromptu incessant incite incumbent indifferent inconspicuous jeopardy lavish lull mediocre mute mythic neglect novice nuance obedient obscure obstruction peace persist plausible plunder profound prophet provoke rebuke reckless refine reluctant remedy resource resonance resolve rigid resilience revitalize reverence rogue ruin sage sentimental skeptical skittish slander stamina stronghold succumb synopsis timid transgression tycoon undermine verify vigilant voracious'.split(
    ' ',
  )
it('covers the entire transcription with distinct keys, comparable choices and original examples', () => {
  expect(senses.map((s) => s.lemma)).toEqual(expected)
  expect(new Set(senses.map((s) => s.id)).size).toBe(100)
  expect(new Set(senses.map((s) => s.example)).size).toBe(100)
  for (const s of senses) {
    expect(s.gloss.length).toBeGreaterThan(7)
    expect(s.example.toLowerCase()).toContain(s.lemma)
    expect(s.variants).toHaveLength(2)
    expect(new Set(s.variants.flatMap((q) => q.options.map((o) => o.text))).size).toBe(10)
    expect(s.variants.map((q) => q.options.find((o) => o.id === q.key)?.text)).toEqual(s.synonyms)
  }
  expect(analogies.length).toBeGreaterThanOrEqual(20)
  expect(new Set(analogies.map((a) => a.relation)).size).toBe(5)
  expect(Object.keys(items)).toHaveLength(200 + analogies.length)
  for (const q of Object.values(items)) {
    expect(q.options).toHaveLength(5)
    expect(new Set(q.options.map((o) => o.id)).size).toBe(5)
    expect(q.options.filter((o) => o.id === q.key)).toHaveLength(1)
    expect(q.options.every((o) => o.explanation.trim().length > 5 && o.text.length > 0)).toBe(true)
  }
})

function seeded(seed = 7) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
function diagnostic(rating: 'new' | 'known' | 'unsure' = 'known') {
  let s = begin(initial(), 'check', seeded())
  for (let i = 0; i < 10; i++) s = gradeSelf(reveal(s), rating)
  return s
}
const start = () => begin(diagnostic(), 'practice', seeded())
function answer(s: Data, ms = 5000) {
  return respond(s, current(s).key, ms)
}
const finish = (s: Data) => {
  while (s.round && s.round.index < s.round.queue.length) s = advance(answer(s))
  return s
}

describe('practice', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 0, 31, 23, 53))
  })
  afterEach(() => vi.useRealTimers())
  it.each(['known', 'new'] as const)(
    'offers five after all %s; self checks do not schedule',
    (r) => {
      const s = diagnostic(r)
      expect(Object.keys(s.cards)).toHaveLength(0)
      const p = begin(s, 'practice', seeded())
      expect(p.round!.queue).toHaveLength(5)
      expect(p.round!.queue.every((q) => s.ratings[q.senseId!] === r)).toBe(true)
      expect(start().round!.queue).toEqual(start().round!.queue)
    },
  )
  it('orders unsure, new, then known and enforces a daily limit', () => {
    let s = begin(initial(), 'check', seeded())
    for (let i = 0; i < 10; i++)
      s = gradeSelf(reveal(s), i === 5 ? 'unsure' : i === 3 ? 'new' : 'known')
    const p = begin(s, 'practice', seeded())
    expect(p.round!.queue.map((q) => s.ratings[q.senseId!])).toEqual([
      'unsure',
      'new',
      'known',
      'known',
      'known',
    ])
    const done = finish(p)
    expect(allowance(done)).toBe(10)
    expect(allowance(finish(begin(done, 'learn', seeded())))).toBe(0)
  })
  it('uses active seconds, locks response, and applies a guess to the same review', () => {
    const s = start()
    expect(answer(s, 8000).attempts[0].rating).toBe(3)
    expect(answer(s, 9000).attempts[0].rating).toBe(2)
    const skipped = respond(s, null, 12)
    expect(skipped.attempts[0].rating).toBe(1)
    expect(respond(skipped, null, 500)).toBe(skipped)
    const g = guess(answer(s))
    expect(g.attempts[0]).toMatchObject({ rating: 2, guessed: true })
    expect(Object.values(g.cards)[0].reps).toBe(1)
    expect(g.cards).toEqual(answer(s, 9000).cards)
    expect(guess(g).cards).toEqual(answer(s).cards)
    const wrong = respond(s, current(s).options.find((o) => o.id !== current(s).key)!.id, 1000)
    expect(wrong.attempts[0].rating).toBe(1)
    expect(stats(wrong).pairs[0].count).toBe(1)
  })
  it('does not count time spent hidden or stopped', () => {
    const c = new ActiveClock(150, 0)
    c.pause(1000)
    c.pause(2000)
    c.resume(50000)
    c.resume(52000)
    expect(c.read(53000)).toBe(4150)
    c.pause(53000)
    expect(c.read(63000)).toBe(4150)
  })
  it('honors due order across reload, rotates keys and counts only next-day retests once', () => {
    let s = advance(answer(start()))
    s = advance(respond(s, null, 500))
    s = finish(s)
    expect(due(s)).toEqual([])
    vi.setSystemTime(new Date(2026, 1, 1, 0, 4))
    const loaded = restore(backup(s))
    const p = begin(loaded, 'review', seeded())
    expect(p.round!.queue[0].senseId).toBe(s.attempts[1].senseId)
    expect(current(p).id).not.toBe(s.attempts[1].itemId)
    expect(localDay()).toBe('2026-02-01')
    expect(allowance(p)).toBe(15)
    const retested = advance(answer(p))
    expect(stats(retested).recall).toEqual([1, 1])
    expect(stats(retested).synonyms).toEqual([4, 5])
    expect(stats(retested).median).toBe(5000)
    const repeated = finish(retested)
    vi.setSystemTime(new Date(2026, 1, 1, 2))
    expect(stats(finish(begin(repeated, 'review', seeded()))).recall).toEqual([5, 5])
  })
  it('separates analogies and unscored practice', () => {
    const s = advance(respond(begin(initial(), 'analogy', seeded()), null, 1000))
    const free = answer(begin(initial(), 'free', seeded()))
    expect(stats(s).analogies).toEqual([0, 1])
    expect(stats(free).synonyms).toEqual([0, 0])
    expect([s.cards, free.cards]).toEqual([{}, {}])
  })
  it('round-trips feedback and rejects corrupt backups', () => {
    const s = answer(start())
    expect(restore(backup(s))).toEqual(s)
    for (const bad of [
      '{}',
      'xxx',
      backup(s).replace('"version":1', '"version":99'),
      backup(s).replace(s.attempts[0].itemId, 'bogus'),
      backup(s).replace('"correct":true', '"correct":false'),
    ])
      expect(() => restore(bad)).toThrow()
  })
  it('retries just the missed words with new variants and preserves FSRS cards', () => {
    const s = finish(advance(respond(start(), null, 1000)))
    const missed = s.attempts[0]
    const extra = begin(s, 'free', seeded(), [missed.senseId!])
    expect(extra.round!.queue).toHaveLength(1)
    expect(current(extra).id).not.toBe(missed.itemId)
    const done = finish(extra)
    expect(done.cards).toEqual(s.cards)
    expect(stats(done)).toEqual(stats(s))
    expect(restore(backup(done))).toEqual(done)
  })
  it('keeps the original time threshold during regrading and across backups', () => {
    const s = answer(start(), 7000)
    const changed = { ...s, settings: { ...s.settings, seconds: 4 } }
    const regraded = guess(restore(backup(guess(changed))))
    expect(regraded.cards).toEqual(s.cards)
    expect(answer(advance(regraded), 5000).attempts[1].rating).toBe(2)
  })
  it('can finish diagnostic coverage even after learning every word', () => {
    let s = initial()
    for (let i = 0; i < 10; i++) {
      vi.setSystemTime(new Date(2026, 4, i + 1))
      s = finish(begin(s, 'learn', seeded()))
    }
    expect(Object.keys(s.cards)).toHaveLength(100)
    expect(begin(s, 'check', seeded()).round?.mode).toBe('check')
  })
  it('rejects modified ratings, schedules, repeated options and IDs', () => {
    const s = finish(start())
    for (const damage of [
      (d: Data) => {
        d.attempts[0].rating = 2
      },
      (d: Data) => {
        d.attempts[1].id = d.attempts[0].id
      },
      (d: Data) => {
        d.attempts[2].order.fill('x')
      },
      (d: Data) => {
        Object.values(d.cards)[0].reps = 200
      },
    ]) {
      const corrupt = structuredClone(s)
      damage(corrupt)
      expect(() => restore(backup(corrupt))).toThrow()
    }
  })
  it('commits exactly one snapshot when tabs race', async () => {
    const original = await load()
    const s = await save(original, start())
    const results = await Promise.allSettled([save(s, answer(s)), save(s, respond(s, null, 400))])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const latest = await load()
    expect(latest.attempts).toHaveLength(1)
    expect(latest.round?.index).toBe(1)
    expect(Object.values(latest.cards)[0].reps).toBe(1)
  })
})
