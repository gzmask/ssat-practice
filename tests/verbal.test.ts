import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { topics } from '../src/verbalBank'
import {
  act,
  focusIds,
  outcome,
  readPlan,
  startVerbal,
  verbalStats,
  type VerbalState,
} from '../src/verbal'
import { initial } from '../src/trainer'
import { backup, restore } from '../src/store'

const plan = 'mgs' + '0'.repeat(56) + 's'
const blank: VerbalState = { plan, past: [] }

describe('verbal section', () => {
  it('has two complete five-choice versions for every numbered skill', () => {
    expect(topics.map((t) => t.n)).toEqual(Array.from({ length: 60 }, (_, i) => i + 1))
    for (const t of topics) {
      expect(t.forms).toHaveLength(2)
      expect(t.forms[0].prompt).not.toBe(t.forms[1].prompt)
      for (const f of t.forms) {
        expect(f.options).toHaveLength(5)
        expect(new Set(f.options).size).toBe(5)
        expect(f.options.every((o) => o.trim() && o.includes(' : ') === t.n > 30)).toBe(true)
        expect(f.prompt.includes(' : ')).toBe(t.n > 30)
        expect(f.why.length).toBeGreaterThan(25)
      }
      expect(t.notes.length).toBeGreaterThan(20)
    }
  })
  it('reads only valid plans and separates paper categories from new work', () => {
    expect(readPlan('#verbal=' + plan)).toBe(plan)
    for (const bad of [
      '#verbal',
      '#verbal=' + plan + 'm',
      '#verbal=' + plan.slice(1),
      '#verbal=x' + plan.slice(1),
      '#verbal=' + '0'.repeat(60),
    ])
      expect(readPlan(bad)).toBeUndefined()
    expect(focusIds(blank, 'm')).toEqual([1])
    expect(focusIds(blank, 'g')).toEqual([2])
    expect(focusIds(blank, 's').sort((a, b) => a - b)).toEqual([3, 60])
    expect(focusIds(blank).sort((a, b) => a - b)).toEqual([1, 2, 3, 60])
    expect(focusIds({ past: [] })).toHaveLength(10)
    expect(verbalStats(blank)).toMatchObject({ secure: 0, total: 4 })
  })
  it('locks practice answers, retries guesses and skips, and requires both forms for confidence', () => {
    let v = startVerbal(blank, [1, 2, 3, 60])
    v = act(v, { choice: 0 })
    expect(act(v, { choice: 1 })).toBe(v)
    v = act(act(v, 'guess'), 'next')
    for (const choice of [null, 2, 0]) v = act(act(v, { choice }), 'next')
    expect(v.session?.phase).toBe('done')
    expect(v.past.map(outcome)).toEqual(['Guessed', 'Skipped', 'Missed', 'Confident'])
    expect(verbalStats(v).retry).toEqual([1, 2, 3])
    expect(verbalStats(v).secure).toBe(0)
    expect(focusIds(v, 'g')).toEqual([2])
    v = startVerbal(v, [60])
    expect(v.session?.rows[0].form).toBe(1)
    v = act(act(v, { choice: 0 }), 'next')
    expect(verbalStats(v).secure).toBe(1)
    expect(focusIds(v)).not.toContain(60)
    expect(verbalStats(act(act(startVerbal(v, [60]), { choice: null }), 'next')).secure).toBe(0)
  })
  it('covers untouched targets before repeating and keeps an exam editable until the deadline', () => {
    const full: VerbalState = { plan: 'm'.repeat(60), past: [] }
    const first = focusIds(full)
    expect(new Set(first).size).toBe(10)
    const past = first.map((n) => ({ n, choice: null, guessed: false, form: 0 as const }))
    expect(focusIds({ ...full, past }).some((n) => first.includes(n))).toBe(false)
    let v = startVerbal(blank, 'exam', 100)
    expect(v.session?.rows.map((r) => r.n)).toEqual(topics.map((t) => t.n))
    v = act(act(v, { choice: 3 }, 200), 'next', 300)
    v = act(act(v, { choice: 0 }, 400), 'guess', 500)
    v = act(act(v, { jump: 0 }, 600), { choice: 0 }, 700)
    expect(v.past).toHaveLength(0)
    expect(v.session?.phase).toBe('answer')
    const before = { ...initial(), verbal: v }
    expect(restore(backup(before))).toEqual(before)
    v = act(v, { choice: 2 }, 100 + 30 * 60 * 1000)
    expect(v.session?.phase).toBe('done')
    expect(v.past.map(outcome).slice(0, 3)).toEqual(['Confident', 'Guessed', 'Skipped'])
    expect(v.past).toHaveLength(60)
    expect(act(v, 'finish')).toBe(v)
    expect(verbalStats(v).retry).toContain(59)
  })
  it('keeps new trouble spots in the mix until secure without editing the paper groups', () => {
    let v = startVerbal(blank, 'exam', 10)
    v = act(act(v, { jump: 3 }, 20), { choice: 0 }, 30)
    v = act(act(v, 'guess', 40), { choice: 0 }, 50)
    v = act(v, 'finish', 60)
    expect(outcome(v.past[3])).toBe('Guessed')
    expect(focusIds(v, 'g')).toEqual([2])
    const isolated = { ...v, past: [v.past[3]] }
    const once = act(act(startVerbal(isolated, [4]), { choice: 0 }), 'next')
    expect(focusIds(once)).toContain(4)
    const twice = act(act(startVerbal(once, [4]), { choice: 0 }), 'next')
    expect(focusIds(twice)).not.toContain(4)
  })
  it('preserves old backups and validates verbal plans, option order, answers and positions', () => {
    expect(restore(backup(initial()))).toEqual(initial())
    const v = act(startVerbal(blank, [60]), { choice: 1 })
    const s = { ...initial(), verbal: v }
    expect(restore(backup(s))).toEqual(s)
    for (const change of [
      (d: VerbalState) => {
        d.plan = 'invalid'
      },
      (d: VerbalState) => {
        d.session!.rows[0].order.fill(0)
      },
      (d: VerbalState) => {
        d.session!.rows[0].choice = 5
      },
      (d: VerbalState) => {
        d.session!.index = 1
      },
      (d: VerbalState) => {
        d.session!.rows[0].n = 0
      },
    ]) {
      const bad = structuredClone(s)
      change(bad.verbal)
      expect(() => restore(backup(bad))).toThrow()
    }
  })
})
