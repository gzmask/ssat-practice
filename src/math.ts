import { z } from 'zod'
import { localDay, shuffle } from './trainer'
import { bank, paperSkills, type Skill } from './mathBank'

export const modes = {
  check: { title: 'Transfer check', seconds: 432, count: 6 },
  diagnostic: { title: 'First 19', seconds: 1380, count: 19 },
  short: { title: 'Pacing sprint', seconds: 360, count: 5 },
  long: { title: 'Pacing stretch', seconds: 720, count: 10 },
  exam: { title: 'Full section', seconds: 1800, count: 25 },
  today: { title: 'Daily practice', seconds: 0, count: 10 },
  speed: { title: 'Speed drills', seconds: 0, count: 6 },
  strategy: { title: 'Recognition', seconds: 0, count: 5 },
  focus: { title: 'Skill practice', seconds: 0, count: 0 },
}
export type Mode = keyof typeof modes
export const skills = Object.keys(bank) as Skill[]
const natural = z.int().nonnegative()
const paper = z
  .strictObject({
    first: z.string().regex(/^[cmsux]{50}$/),
    review: z.string().regex(/^[-cm]{50}$/),
    seconds: natural.max(86400),
  })
  .refine((p) => (p.seconds ? /[cm]/.test(p.review) : !/[cm]/.test(p.review)))
export function readMathPlan(hash: string) {
  if (!hash.startsWith('#math=')) return
  const [first, review = '-'.repeat(50), time = '0', ...extra] = hash.slice(6).split('.')
  if (extra.length || !/^\d+$/.test(time)) return
  return paper.safeParse({ first, review, seconds: Number(time) }).data
}
const option = z.int().min(0).max(4)
const row = z.strictObject({
  skill: z.enum(skills),
  form: natural.max(1000000),
  order: z
    .array(option)
    .length(5)
    .refine((a) => new Set(a).size === 5),
  choice: option.nullable(),
  guessed: z.boolean(),
  skipped: z.boolean(),
  changes: natural,
  visits: natural,
  firstSeen: natural.nullable(),
  firstMs: natural,
  ms: natural,
  hints: z.literal([0, 1, 2]),
  locked: z.boolean(),
  variation: z.boolean(),
})
export type Row = z.infer<typeof row>
const run = z
  .strictObject({
    mode: z.enum(Object.keys(modes) as Mode[]),
    started: natural,
    ended: natural.nullable(),
    since: natural.nullable(),
    index: natural,
    rows: z.array(row).min(1).max(100),
  })
  .refine((s) => {
    const timed = modes[s.mode].seconds > 0
    if (
      s.index >= s.rows.length ||
      !s.rows[s.index].visits ||
      (timed && s.rows.length !== modes[s.mode].count)
    )
      return false
    if (s.since !== null && (s.rows[s.index].locked || s.since < s.started)) return false
    if (
      s.ended !== null &&
      (s.since !== null || s.ended < s.started || (timed && s.ended > deadline(s)))
    )
      return false
    return s.rows.every((r, i) => {
      if (r.firstMs > r.ms || (r.guessed && r.choice === null)) return false
      if (
        r.firstSeen !== null &&
        (r.firstSeen < s.started || (s.ended !== null && r.firstSeen > s.ended))
      )
        return false
      if ((r.visits === 0) !== (r.firstSeen === null)) return false
      if (!r.visits && (r.choice !== null || r.ms || r.locked || r.hints || r.skipped || r.changes))
        return false
      if (timed) return !r.locked && !r.hints && !r.variation
      return (
        (r.choice === null || r.locked) &&
        (s.ended !== null ? r.locked : i < s.index ? r.locked : i === s.index ? true : !r.visits)
      )
    })
  })
export type Run = z.infer<typeof run>
export const mathSchema = z.strictObject({
  paper: paper.optional(),
  history: z.array(run.refine((s) => s.ended !== null)),
  session: run.refine((s) => s.ended === null).optional(),
  report: z.boolean().optional(),
})
export type MathState = z.infer<typeof mathSchema>
export function deadline(s: Run): number {
  return s.started + modes[s.mode].seconds * 1000
}
export function status(r: Row) {
  if (!r.visits) return 'Unreached'
  if (r.choice === null) return r.skipped ? 'Skipped' : 'Unfinished'
  if (r.choice !== 0) return 'Incorrect'
  if (r.hints) return 'Assisted'
  if (r.guessed) return 'Guessed'
  return 'Correct'
}
export function mathSummary(s: Run) {
  const count = (f: (r: Row) => boolean) => s.rows.filter(f).length
  const correct = count((r) => r.choice === 0),
    wrong = count((r) => r.choice !== null && r.choice !== 0)
  return {
    correct,
    wrong,
    raw: correct - wrong / 4,
    unseen: count((r) => !r.visits),
    skipped: count((r) => status(r) === 'Skipped'),
    unfinished: count((r) => status(r) === 'Unfinished'),
    assisted: count((r) => !!r.hints),
    returned: count((r) => r.skipped && r.choice !== null),
    over: s.rows.reduce((sum, r) => sum + Math.max(0, r.ms - 72000), 0),
  }
}

const days = [1, 3, 7, 14, 30]
function plusDays(time: number, n: number) {
  const d = new Date(time)
  d.setDate(d.getDate() + n)
  return +d
}
function fresh() {
  return {
    stage: 'New',
    due: Infinity,
    tries: 0,
    clean: 0,
    streak: 0,
    since: 0,
    last: 0,
    slow: false,
  }
}
// Only completed rounds count. Never turn a blank at the deadline into evidence of a misconception.
export function profile(v: MathState) {
  const records = Object.fromEntries(skills.map((id) => [id, fresh()])) as Record<
    Skill,
    ReturnType<typeof fresh>
  >
  for (const s of v.history) {
    const time = s.ended!
    for (const r of s.rows) {
      if (!r.visits || (r.choice === null && !r.skipped)) continue
      const p = records[r.skill]
      p.tries++
      p.slow = r.ms > (modes[s.mode].seconds ? 72 : bank[r.skill].target) * 1000
      if (status(r) !== 'Correct') {
        p.stage = r.choice === null ? 'Check again' : 'Learning'
        p.streak = 0
        p.due = plusDays(time, 1)
      } else {
        p.clean++
        if (
          !p.streak ||
          (time >= p.due && localDay(new Date(time)) !== localDay(new Date(p.last)))
        ) {
          if (!p.streak) p.since = time
          p.streak++
          p.due = plusDays(time, days[Math.min(p.streak - 1, days.length - 1)])
        }
        if (time < plusDays(p.since, 7)) p.stage = 'Applied'
        else if (modes[s.mode].seconds && r.ms <= 72000) p.stage = 'Fluent'
        else if (p.stage !== 'Fluent' || p.slow) p.stage = 'Retained'
        if (p.slow) p.due = Math.min(p.due, plusDays(time, 1))
      }
      p.last = time
    }
  }
  return records
}
export function recommendations(v: MathState, now = Date.now()) {
  const stats = profile(v)
  const paper = v.paper
  const targets = new Set(
    paperSkills.filter((_, i) => paper && 'ms'.includes(paper.first[i]) && paper.review[i] !== 'c'),
  )
  const transfer = new Set(
    paperSkills.filter((_, i) => paper && (paper.first[i] === 'u' || paper.review[i] !== '-')),
  )
  function priority(k: Skill) {
    const p = stats[k]
    if (p.due <= now) return 0
    if (!p.tries) return targets.has(k) ? 1 : transfer.has(k) ? 2 : 3
    return p.slow || !p.streak ? 4 : 5
  }
  return shuffle(skills, Math.random).sort(
    (a, b) => priority(a) - priority(b) || stats[a].due - stats[b].due,
  )
}
function selection(v: MathState, mode: Mode, now: number, ids: Skill[]) {
  const mix = (pool: Skill[]) => shuffle(pool, Math.random).slice(0, modes[mode].count)
  switch (mode) {
    case 'focus':
      return [...new Set(ids)]
    case 'check':
      return mix(paperSkills.slice(19, 25))
    case 'diagnostic':
      return paperSkills.slice(0, 19)
    case 'speed':
      return mix(skills.filter((k) => bank[k].target <= 20))
    case 'strategy':
      return mix(['strategy', 'equivalent', 'algebraArea', 'logic', 'multiple'])
    case 'today': {
      const priority = recommendations(v, now)
      const warm = priority.filter((k) => bank[k].target <= 20).slice(0, 2)
      return [...new Set([...warm, ...priority])].slice(0, modes.today.count)
    }
    default:
      return mix(skills)
  }
}
function newRow(skill: Skill, form: number, variation = false): Row {
  return {
    skill,
    form,
    variation,
    order: shuffle([0, 1, 2, 3, 4], Math.random),
    choice: null,
    guessed: false,
    skipped: false,
    changes: 0,
    visits: 0,
    firstSeen: null,
    firstMs: 0,
    ms: 0,
    hints: 0,
    locked: false,
  }
}
function enter(r: Row, now: number): Row {
  return { ...r, visits: r.visits + 1, firstSeen: r.firstSeen ?? now }
}
export function startMath(
  v: MathState,
  mode: Mode,
  now = Date.now(),
  ids: Skill[] = [],
): MathState {
  if (v.session) return v
  const next = new Map<Skill, number>()
  for (const s of v.history) for (const r of s.rows) next.set(r.skill, r.form + 1)
  const rows = selection(v, mode, now, ids).map((id) =>
    newRow(id, next.get(id) ?? Math.floor(Math.random() * 20)),
  )
  if (!rows.length) return v
  rows[0] = enter(rows[0], now)
  return {
    ...v,
    report: false,
    session: { mode, started: now, since: now, index: 0, ended: null, rows },
  }
}
export type Action =
  | 'hint'
  | 'guess'
  | 'next'
  | 'finish'
  | 'tick'
  | 'hide'
  | 'show'
  | { choice: number | null }
  | { jump: number }
export function activeMs(s: Run, now: number) {
  return s.since === null ? 0 : Math.max(0, now - s.since)
}
export function mathAct(v: MathState, action: Action, now = Date.now()): MathState {
  const s = v.session
  if (!s) return v
  const timed = !!modes[s.mode].seconds
  const at = Math.max(s.started, timed ? Math.min(now, deadline(s)) : now)
  const expired = timed && now >= deadline(s)
  if (
    !expired &&
    (action === 'tick' ||
      (action === 'show' && s.since !== null) ||
      (action === 'hide' && s.since === null))
  )
    return v
  const rows = s.rows.slice(),
    i = s.index
  const r = (rows[i] = { ...rows[i] })
  const elapsed = activeMs(s, at)
  r.ms += elapsed
  if (r.visits === 1) r.firstMs += elapsed
  const update = (index = i, since: number | null = at): MathState => ({
    ...v,
    session: { ...s, index, since, rows },
  })
  if (
    expired ||
    action === 'finish' ||
    (!timed && action === 'next' && r.locked && i === rows.length - 1)
  ) {
    const completed = timed ? rows : rows.filter((a) => a.locked)
    if (!completed.length) return { ...v, session: undefined, report: false }
    const result = {
      ...s,
      rows: completed,
      index: Math.min(i, completed.length - 1),
      since: null,
      ended: Math.max(at, s.started),
    }
    return { ...v, history: [...v.history, result], session: undefined, report: true }
  }
  if (action === 'hide') return update(i, null)
  if (action === 'show') return r.locked ? v : update()
  if (action === 'guess') {
    if (r.choice === null) return v
    r.guessed = !r.guessed
    if (timed) return update()
    // Feedback time never counts. A lucky correct answer gets the same retry as a miss.
    if (!r.variation && r.choice === 0 && !r.hints) {
      if (r.guessed) rows.splice(i + 1, 0, newRow(r.skill, r.form + 1, true))
      else if (rows[i + 1]?.variation) rows.splice(i + 1, 1)
    }
    return update(i, null)
  }
  if (action === 'hint') {
    if (timed || r.locked || r.hints === 2) return v
    r.hints = r.hints === 0 ? 1 : 2
    return update()
  }
  if (action === 'next' || (typeof action === 'object' && 'jump' in action)) {
    const index = action === 'next' ? i + 1 : action.jump
    if ((!timed && (action !== 'next' || !r.locked)) || !rows[index] || index === i) return v
    if (r.choice === null) r.skipped = true
    rows[index] = enter(rows[index], at)
    return update(index)
  }
  if (typeof action !== 'object' || r.locked) return v
  if (action.choice !== null && !r.order.includes(action.choice)) return v
  if (timed && r.choice === action.choice) return v
  if (r.choice !== null && r.choice !== action.choice) r.changes++
  r.choice = action.choice
  if (timed) {
    r.guessed = false
    return update()
  }
  r.locked = true
  if (r.choice === null) r.skipped = true
  if (!r.variation && status(r) !== 'Correct')
    rows.splice(i + 1, 0, newRow(r.skill, r.form + 1, true))
  return update(i, null)
}
