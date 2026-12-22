import { z } from 'zod'
import { topics } from './verbalBank'
import { shuffle } from './trainer'

// One character per paper question. Never put a student's plan in the site bundle.
const planCode = z
  .string()
  .regex(/^[0mgs]{60}$/)
  .regex(/[mgs]/)
export function readPlan(hash: string) {
  if (hash.startsWith('#verbal=')) return planCode.safeParse(hash.slice(8)).data
}
export const groups = { m: 'Missed', s: 'Skipped', g: 'Guessed' }
export type Group = keyof typeof groups
export function paperGroup(plan: string | undefined, n: number) {
  const code = plan?.[n - 1]
  return code === 'm' || code === 's' || code === 'g' ? code : undefined
}

const option = z.int().min(0).max(4)
const answer = z.strictObject({
  n: z.int().min(1).max(60),
  form: z.literal([0, 1]),
  choice: option.nullable(),
  guessed: z.boolean(),
})
const row = answer.extend({
  order: z
    .array(option)
    .length(5)
    .refine((a) => new Set(a).size === 5),
})
const session = z
  .strictObject({
    rows: z.array(row).min(1).max(60),
    index: z.int().nonnegative(),
    phase: z.enum(['answer', 'feedback', 'done']),
    deadline: z.int().positive().nullable(),
  })
  .refine(({ rows, index, phase, deadline }) => {
    if (index >= rows.length || new Set(rows.map((r) => r.n)).size !== rows.length) return false
    if (deadline)
      return phase !== 'feedback' && rows.length === 60 && rows.every((r, i) => r.n === i + 1)
    return (
      rows.length <= 10 &&
      (phase === 'done' ||
        rows.every((r, i) => i < index + Number(phase === 'feedback') || r.choice === null))
    )
  })
export const verbalSchema = z
  .strictObject({
    plan: planCode.optional(),
    past: z.array(answer),
    session: session.optional(),
  })
  .refine((v) =>
    [...v.past, ...(v.session?.rows ?? [])].every((a) => !a.guessed || a.choice !== null),
  )
export type VerbalState = z.infer<typeof verbalSchema>
export type Row = z.infer<typeof row>
type Answer = z.infer<typeof answer>
export function outcome(a: Answer) {
  if (a.choice === null) return 'Skipped'
  if (a.choice !== 0) return 'Missed'
  return a.guessed ? 'Guessed' : 'Confident'
}
export function verbalStats(v: VerbalState) {
  const latest = new Map<number, Answer>()
  const mastered = new Set<number>()
  const needsWork = new Set<number>()
  for (const a of v.past) {
    const prev = latest.get(a.n)
    if (outcome(a) !== 'Confident') {
      mastered.delete(a.n)
      needsWork.add(a.n)
    } else if (prev && prev.form !== a.form && outcome(prev) === 'Confident') {
      mastered.add(a.n)
      needsWork.delete(a.n)
    }
    latest.set(a.n, a)
  }
  const targets = topics.map((t) => t.n).filter((n) => !v.plan || paperGroup(v.plan, n))
  const retry = [...latest.values()].filter((a) => outcome(a) !== 'Confident').map((a) => a.n)
  return {
    latest,
    mastered,
    targets,
    retry,
    extra: [...needsWork].filter((n) => !targets.includes(n)),
    total: targets.length,
    secure: targets.filter((n) => mastered.has(n)).length,
  }
}
export function focusIds(v: VerbalState, group?: Group) {
  const { latest, mastered, targets, retry, extra } = verbalStats(v)
  const pool = group
    ? targets.filter((n) => paperGroup(v.plan, n) === group)
    : [...targets, ...extra]
  const open = pool.filter((n) => !mastered.has(n))
  // Rotate through unseen material before revisiting it. Shuffle within each tier.
  const rank = (n: number) => (!latest.has(n) ? 0 : retry.includes(n) ? 1 : 2)
  return shuffle(open.length ? open : pool, Math.random)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 10)
}
export function startVerbal(
  v: VerbalState,
  selection: number[] | 'exam',
  now = Date.now(),
): VerbalState {
  const { latest } = verbalStats(v)
  const ids = selection === 'exam' ? topics.map((t) => t.n) : selection.slice(0, 10)
  if (!ids.length) return v
  return {
    ...v,
    session: {
      rows: ids.map((n) => ({
        n,
        form: latest.get(n)?.form === 0 ? 1 : 0,
        order: shuffle([0, 1, 2, 3, 4], Math.random),
        choice: null,
        guessed: false,
      })),
      index: 0,
      phase: 'answer',
      deadline: selection === 'exam' ? now + 30 * 60 * 1000 : null,
    },
  }
}
export type Action =
  'guess' | 'next' | 'finish' | 'tick' | { choice: number | null } | { jump: number }
function recorded({ n, form, choice, guessed }: Row): Answer {
  return { n, form, choice, guessed }
}
export function act(v: VerbalState, action: Action, now = Date.now()): VerbalState {
  const s = v.session
  if (!s || s.phase === 'done') return v
  const { index, rows, deadline, phase } = s
  const current = rows[index]
  if (deadline && (now >= deadline || action === 'finish')) {
    return { ...v, past: [...v.past, ...rows.map(recorded)], session: { ...s, phase: 'done' } }
  }
  if (action === 'tick' || action === 'finish') return v
  if (action === 'next' && phase === 'feedback') {
    const done = index === rows.length - 1
    return {
      ...v,
      past: [...v.past, recorded(current)],
      session: { ...s, index: done ? index : index + 1, phase: done ? 'done' : 'answer' },
    }
  }
  if (action === 'next' || (typeof action === 'object' && 'jump' in action)) {
    const jump = action === 'next' ? index + 1 : action.jump
    return deadline && rows[jump] ? { ...v, session: { ...s, index: jump } } : v
  }
  const updated = rows.slice()
  if (action === 'guess') {
    if (current.choice === null) return v
    updated[index] = { ...current, guessed: !current.guessed }
  } else {
    if (
      phase === 'feedback' ||
      (deadline && current.choice === action.choice) ||
      (action.choice !== null && !current.order.includes(action.choice))
    )
      return v
    updated[index] = { ...current, choice: action.choice, guessed: false }
  }
  return { ...v, session: { ...s, rows: updated, phase: deadline ? 'answer' : 'feedback' } }
}
