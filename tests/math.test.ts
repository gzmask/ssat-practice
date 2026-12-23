import { describe, expect, it } from 'vitest'
import { bank, paperSkills, question, type Skill } from '../src/mathBank'
import {
  mathAct,
  startMath,
  profile,
  mathSummary,
  readMathPlan,
  recommendations,
  type MathState,
  type Mode,
} from '../src/math'
import { initial } from '../src/trainer'
import 'fake-indexeddb/auto'
import { backup, restore } from '../src/store'

const t = +new Date(2026, 1, 1, 12)
const empty: MathState = { history: [] }
const run = (mode: Mode, state = empty) => startMath(state, mode, t)
const day = 86400000
describe('original variants', () => {
  it('covers both sections with five distinct choices, a worked example and a new prompt on retry', () => {
    expect(paperSkills).toHaveLength(50)
    for (const skill of Object.keys(bank) as Skill[]) {
      for (let form = 0; form < 80; form++) {
        const q = question({ skill, form })
        expect(q.prompt, skill).not.toEqual(question({ skill, form: form + 1 }).prompt)
        expect(q.options).toHaveLength(5)
        expect(new Set(q.options).size, skill).toBe(5)
        expect(q.options.every((o) => !!o && !/undefined|NaN|Infinity/.test(o))).toBe(true)
        expect(q.solution.length).toBeGreaterThan(10)
        expect(q.hint.length).toBeGreaterThan(5)
      }
    }
  })
  it('checks all six transfer keys against the question data, not just the stored label', () => {
    for (let form = 0; form < 60; form++) {
      const get = (skill: Skill) => question({ skill, form })
      const numbers = (skill: Skill) => get(skill).prompt.match(/\d+/g)!.map(Number)
      const [angle, k] = numbers('angle')
      expect(+get('angle').options[0]).toBe(180 - angle * (1 + k))
      const [cost, pct] = numbers('discount')
      expect(+get('discount').options[0]).toBe((cost * (100 - pct)) / 100)
      const [count] = numbers('arrange')
      expect([6, 7]).not.toContain(count)
      let product = 1
      for (let n = 2; n <= count; n++) product *= n
      expect(+get('arrange').options[0]).toBe(product)
      expect(+get('units').options[0]).toBe(numbers('units').reduce((x, y) => x * y))
      const [a, b, c] = numbers('probability')
      const [num, den] = get('probability').options[0].split('/').map(Number)
      expect(num * (a + b + c)).toBe(den * (a + b))
      const table = get('chart')
      const values = table.bars!
      const mode = values.find((v, i) => values.indexOf(v) !== i)!
      expect(+table.options[0]).toBe(values[table.prompt.includes('Thursday') ? 3 : 6] - mode)
    }
  })
  it('keeps the cold transfer check mixed and generates new material', () => {
    const a = run('check')
    const b = run('check', mathAct(a, 'finish', t + 5))
    expect(a.session!.rows.map((r) => r.skill).sort()).toEqual(paperSkills.slice(19, 25).sort())
    expect(b.session!.rows.every((r) => r.form > 0)).toBe(true)
    for (const r of a.session!.rows) expect([...r.order].sort()).toEqual([0, 1, 2, 3, 4])
  })
})
describe('math clock', () => {
  it.each([
    ['check', 6, 432],
    ['diagnostic', 19, 1380],
    ['short', 5, 360],
    ['long', 10, 720],
    ['exam', 25, 1800],
  ] as const)('enforces %s even on a late answer', (mode, n, seconds) => {
    const v = run(mode)
    expect(v.session!.rows).toHaveLength(n)
    const last = mathAct(v, { choice: 0 }, t + seconds * 1000 - 1)
    expect(last.session?.rows[0].choice).toBe(0)
    const expired = mathAct(last, { choice: 1 }, t + seconds * 1000 + 100)
    expect(expired.session).toBeUndefined()
    expect(mathSummary(expired.history[0])).toMatchObject({
      correct: 1,
      wrong: 0,
      unseen: n - 1,
      raw: 1,
    })
    expect(mathAct(expired, 'tick', t + 2000000)).toBe(expired)
    expect(profile(expired)[v.session!.rows[1].skill].tries).toBe(0)
  })
  it('separates unseen, deliberate skips, changed answers, hidden and cumulative time', () => {
    let s = run('check')
    s = mathAct(s, 'next', t + 5000)
    s = mathAct(s, 'hide', t + 8000)
    s = mathAct(s, 'show', t + 28000)
    s = mathAct(s, { choice: 2 }, t + 30000)
    s = mathAct(s, { jump: 0 }, t + 32000)
    s = mathAct(s, { choice: 3 }, t + 33000)
    s = mathAct(s, { choice: 0 }, t + 35000)
    s = mathAct(s, 'finish', t + 37000)
    const result = s.history[0]
    expect(result.rows[0]).toMatchObject({
      firstMs: 5000,
      ms: 10000,
      visits: 2,
      changes: 1,
      skipped: true,
    })
    expect(result.rows[1].ms).toBe(7000)
    expect(mathSummary(result)).toMatchObject({
      correct: 1,
      wrong: 1,
      unseen: 4,
      raw: 0.75,
      returned: 1,
    })
    expect(restore(backup({ ...initial(), math: s })).math).toEqual(s)
  })
  it('cannot get a hint or see feedback in a test', () => {
    const s = run('exam')
    expect(mathAct(s, 'hint', t + 1)).toBe(s)
    expect(mathAct(s, { choice: 2 }, t + 1).session?.rows[0].locked).toBe(false)
  })
})
describe('skills and paper', () => {
  function answer(v: MathState, now: number, a: number, help = false) {
    let s = startMath(v, 'focus', now, ['angle'])
    if (help) s = mathAct(s, 'hint', now + 1)
    s = mathAct(s, { choice: a }, now + 2000)
    return mathAct(s, 'finish', now + 5000)
  }
  it('schedules clean recalls on different days and only awards fluency on a delayed timed transfer', () => {
    let s = answer(empty, t, 0, true)
    expect(profile(s).angle.stage).toBe('Learning')
    s = answer(s, t + 10000, 0)
    expect(profile(s).angle.stage).toBe('Applied')
    s = answer(s, t + 30000, 0)
    expect(profile(s).angle.due).toBe(t + 10000 + 5000 + day)
    s = answer(s, t + day + 30000, 0)
    expect(profile(s).angle.due).toBe(t + 4 * day + 35000)
    s = answer(s, t + 8 * day, 0)
    expect(profile(s).angle.stage).toBe('Retained')
    const time = t + 20 * day
    s = startMath(s, 'check', time)
    s = mathAct(s, { jump: s.session!.rows.findIndex((r) => r.skill === 'angle') }, time)
    s = mathAct(s, { choice: 0 }, time + 4000)
    s = mathAct(s, 'finish', time + 4100)
    expect(profile(s).angle.stage).toBe('Fluent')
    expect(profile(answer(s, time + 9000, 1)).angle.stage).toBe('Learning')
  })
  it('treats a guessed practice answer as non-independent and allows a fresh try', () => {
    let s = startMath(empty, 'focus', t, ['angle'])
    s = mathAct(s, { choice: 0 }, t + 2000)
    s = mathAct(s, 'guess', t + 35000)
    expect(s.session?.rows).toHaveLength(2)
    expect(s.session?.rows[0].ms).toBe(2000)
    expect(profile(mathAct(s, 'finish', t + 36000)).angle.clean).toBe(0)
    s = mathAct(s, 'guess', t + 37000)
    expect(s.session?.rows).toHaveLength(1)
    expect(profile(mathAct(s, 'next', t + 40000)).angle.clean).toBe(1)
  })
  it('keeps slow independent answers separate from incorrect and untouched ones', () => {
    let s = run('short')
    const [slow, unfinished, unseen] = s.session!.rows
    s = mathAct(s, { choice: 0 }, t + 100000)
    s = mathAct(s, 'next', t + 101000)
    s = mathAct(s, 'tick', t + 360000)
    expect(mathSummary(s.history[0])).toMatchObject({
      correct: 1,
      wrong: 0,
      skipped: 0,
      unfinished: 1,
      unseen: 3,
    })
    expect(profile(s)[slow.skill]).toMatchObject({ slow: true, clean: 1 })
    expect(profile(s)[unfinished.skill].tries).toBe(0)
    expect(profile(s)[unseen.skill].tries).toBe(0)
  })
  it('assigns an immediate variation once, locks feedback, and excludes reading time', () => {
    let s = startMath(empty, 'focus', t, ['angle'])
    s = mathAct(s, { choice: 1 }, t + 2000)
    expect(s.session!.rows).toHaveLength(2)
    expect(mathAct(s, { choice: 0 }, t + 2200)).toBe(s)
    s = mathAct(s, 'next', t + 80000)
    expect(s.session!.rows[0].ms).toBe(2000)
    expect(s.session!.rows[1].form).not.toBe(s.session!.rows[0].form)
    s = mathAct(s, { choice: 3 }, t + 81000)
    expect(s.session!.rows).toHaveLength(2)
  })
  it('prioritizes due reviews and keeps a private first pass separate from assisted paper retests', () => {
    const first = 'm' + 'c'.repeat(48) + 'u'
    const review = '-'.repeat(49) + 'c'
    const plan = readMathPlan('#math=' + first + '.' + review + '.50')
    expect(plan).toEqual({ first, review, seconds: 50 })
    expect(readMathPlan('#math=wrong')).toBeUndefined()
    const state = { ...empty, paper: plan }
    expect(profile(state)[paperSkills[49]].tries).toBe(0)
    expect(recommendations(state, t)[0]).toBe(paperSkills[0])
    expect(recommendations(answer(state, t, 1), t + day + 10000)[0]).toBe('angle')
  })
  it('preserves legacy data and rejects broken answers and out-of-range indexes', () => {
    expect(restore(backup(initial())).math).toBeUndefined()
    const math = run('check')
    expect(restore(backup({ ...initial(), math })).math).toEqual(math)
    math.session!.index = 6
    expect(() => restore(backup({ ...initial(), math }))).toThrow()
    math.session!.index = 0
    math.session!.rows[0].order = [0, 1, 1, 2, 3]
    expect(() => restore(backup({ ...initial(), math }))).toThrow()
  })
})
