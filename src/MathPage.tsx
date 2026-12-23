import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  Flag,
  Lightbulb,
  RotateCcw,
  Timer,
  Zap,
} from 'lucide-react'
import type { Data } from './trainer'
import { bank, paperSkills, question, type Problem, type Skill } from './mathBank'
import {
  activeMs,
  deadline,
  mathAct,
  mathSummary,
  modes,
  profile,
  readMathPlan,
  skills,
  startMath,
  status,
  type Action,
  type MathState,
  type Mode,
  type Row,
  type Run,
} from './math'
import './math.css'

const Formula = lazy(() => import('./MathFormula'))
const empty: MathState = { history: [] }
type Start = (mode: Mode, ids?: Skill[]) => void
type Send = (a: Action) => void
type Paper = NonNullable<MathState['paper']>
function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function date(t: number) {
  return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
function PaperScores({ paper: p }: { paper: Paper }) {
  const count = (key: string) => [...p.first].filter((c) => c === key).length
  const total = p.review.replaceAll('-', '').length
  return (
    <>
      <p>
        First pass · {count('c')} right · {count('m')} missed · {count('s')} skipped · {count('u')}{' '}
        unreached{count('x') ? ` · ${count('x')} excluded` : ''}
      </p>
      {total > 0 && (
        <p>
          After review · {p.review.split('c').length - 1}/{total} right in {clock(p.seconds * 1000)}
        </p>
      )}
      <small>
        Paper results guide practice, not mastery. A later attempt never changes the first score.
      </small>
    </>
  )
}
function PaperPlan({
  paper,
  load,
  start,
}: {
  paper?: Paper
  load: (p: Paper) => void
  start: Start
}) {
  const [link, setLink] = useState('')
  const plan = readMathPlan('#math=' + link.trim().split('#math=').at(-1))
  return (
    <section className="card m-stack">
      {paper && (
        <>
          <h2>Paper baseline</h2>
          <PaperScores paper={paper} />
          <details>
            <summary>Review by paper question</summary>
            {['Section 1', 'Section 4'].map((name, j) => (
              <div key={name}>
                <h3>{name}</h3>
                {paperSkills.slice(25 * j, 25 * j + 25).map((k, i) => {
                  const n = 25 * j + i
                  const label = (
                    {
                      c: 'Right',
                      m: 'Missed',
                      s: 'Skipped',
                      u: 'Unreached',
                      x: 'Excluded',
                    } as Record<string, string>
                  )[paper.first[n]]
                  return (
                    <button className="m-topic" key={i} onClick={() => start('focus', [k])}>
                      #{i + 1} · {bank[k].title}
                      <small>
                        {label}
                        {paper.review[n] !== '-'
                          ? paper.review[n] === 'c'
                            ? ' → Right'
                            : ' → Missed'
                          : ''}
                      </small>
                    </button>
                  )
                })}
              </div>
            ))}
          </details>
        </>
      )}
      <details>
        <summary>Use a math study link</summary>
        <div className="m-stack">
          <small>Paste the private link or code. This replaces the paper baseline only.</small>
          <input
            aria-label="Math study code"
            autoComplete="off"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <button
            className="secondary"
            disabled={!plan}
            onClick={() => {
              if (plan) {
                load(plan)
                setLink('')
              }
            }}
          >
            Load paper
          </button>
        </div>
      </details>
    </section>
  )
}
export function MathProgress({ state: v }: { state: MathState }) {
  const records = Object.values(profile(v))
  const timed = v.history.filter((s) => modes[s.mode].seconds)
  const last = timed.at(-1)
  const result = last && mathSummary(last)
  const previous = last && timed.filter((s) => s.mode === last.mode).at(-2)
  const prior = previous && mathSummary(previous)
  return (
    <section className="card">
      <h2>Math Coach</h2>
      {v.paper && <PaperScores paper={v.paper} />}
      <p>
        Skills tried{' '}
        <b>
          {records.filter((r) => r.tries).length} / {skills.length}
        </b>
      </p>
      <p>
        Retained or fluent{' '}
        <b>{records.filter((r) => ['Retained', 'Fluent'].includes(r.stage)).length}</b>
      </p>
      <p>
        Ready for review <b>{records.filter((r) => r.due <= Date.now()).length}</b>
      </p>
      {last && result && (
        <>
          <p>
            Latest · {modes[last.mode].title}
            <b>
              {result.correct}/{last.rows.length} right
            </b>
          </p>
          <small>
            {last.rows.length - result.unseen} reached · {result.wrong} wrong · {result.raw} raw.
            {prior && (
              <>
                Previous {modes[last.mode].title}: {prior.correct} right · {prior.unseen} unreached
                · {prior.raw} raw.{' '}
              </>
            )}
            Open Math for question times and solutions.
          </small>
        </>
      )}
    </section>
  )
}
function ArrangementLab() {
  const [order, setOrder] = useState('')
  const [found, setFound] = useState<string[]>([])
  const [message, setMessage] = useState('')
  function place(id: string) {
    const next = order + id
    if (next.length < 3) {
      setOrder(next)
      return
    }
    if (found.includes(next)) setMessage(next + ' was already counted. Try a different start.')
    else {
      setFound([...found, next])
      setMessage(next + ' is a new order.')
    }
    setOrder('')
  }
  return (
    <div className="m-stack">
      <p>Tap three books in order. Can you find all six shelf arrangements?</p>
      <div className="m-books">
        {['A', 'B', 'C'].map((id) => (
          <button
            key={id}
            className="secondary"
            aria-label={'Place ' + id}
            disabled={order.includes(id)}
            onClick={() => place(id)}
          >
            {id}
          </button>
        ))}
      </div>
      <div role="status">
        <b>{found.length} of 6 orders found</b>
        <p>
          {order
            ? order.padEnd(3, '_').split('').join(' ') +
              ' · ' +
              (3 - order.length) +
              ' left to place'
            : message}
        </p>
        <small>{found.join(' · ')}</small>
      </div>
    </div>
  )
}
function Home({
  v,
  start,
  load,
  open,
}: {
  v: MathState
  start: Start
  load: (p: Paper) => void
  open: (index: number) => void
}) {
  const records = profile(v)
  const due = skills.filter((k) => records[k].due <= Date.now())
  const [showAll, setShowAll] = useState(false)
  const [topic, setTopic] = useState<Skill | undefined>()
  const ordered = skills
    .slice()
    .sort((a, b) => records[a].due - records[b].due || bank[a].title.localeCompare(bank[b].title))
  return (
    <div className="math m-stack">
      <section className="card m-hero">
        <svg viewBox="0 0 160 144" aria-hidden="true">
          <g fill="none" stroke="#f8d79b">
            <circle cx="82" cy="75" r="58" strokeDasharray="3 5" />
            <path d="M35 109 77 17 137 95Z" fill="#95c6ae33" />
            <path d="M77 17 90 101M35 109 107 56" />
            <circle cx="77" cy="17" r="5" fill="#f7d383" />
            <circle cx="35" cy="109" r="5" fill="#f7d383" />
            <circle cx="137" cy="95" r="5" fill="#f7d383" />
          </g>
        </svg>
        <div className="v-kicker">Upper Level · Quantitative</div>
        <h1>Math Coach</h1>
        <p>
          {skills.filter((k) => records[k].tries).length} skills tried · {due.length} due
        </p>
      </section>
      <section className="card m-stack m-check">
        <div className="row">
          <h2>Transfer check</h2>
          <b>7:12</b>
        </div>
        <p>
          Six new questions, mixed together. Try them before reviewing the lessons. No hints or
          feedback until the end.
        </p>
        <button className="primary" onClick={() => start('check')}>
          Start transfer check <ArrowRight />
        </button>
      </section>
      <section className="card m-stack">
        <h2>
          <BookOpen /> Today’s workout
        </h2>
        <p>
          Warm up, revisit due skills and explore new ones. Try a fresh variation after a miss or
          hint. Finish with a pacing sprint.
        </p>
        <button className="primary" onClick={() => start('today')}>
          Start daily practice
        </button>
        {due.length > 0 && (
          <button className="secondary" onClick={() => start('focus', due.slice(0, 10))}>
            <RotateCcw /> Review {Math.min(10, due.length)} due
          </button>
        )}
        <div className="m-pair">
          <button className="secondary" onClick={() => start('speed')}>
            <Zap />
            Speed drills
          </button>
          <button className="secondary" onClick={() => start('strategy')}>
            <Lightbulb />
            Recognition
          </button>
        </div>
      </section>
      <section className="card m-stack">
        <h2>
          <Timer /> Pacing practice
        </h2>
        <p>
          First pass: keep moving. Save tough questions for a second look. Timers keep running if
          you leave.
        </p>
        <div className="m-pair">
          {(['short', 'long', 'diagnostic', 'exam'] as const).map((m) => (
            <button className="secondary m-mode" key={m} onClick={() => start(m)}>
              <b>
                {modes[m].count} questions · {modes[m].seconds / 60} min
              </b>
              <small>
                {m === 'exam'
                  ? 'Mock section'
                  : m === 'diagnostic'
                    ? 'First 19 · No cues'
                    : 'With pace cues'}
              </small>
            </button>
          ))}
        </div>
      </section>
      {v.history.length > 0 && (
        <section className="card m-stack">
          <h2>Round history</h2>
          {v.history
            .slice(showAll ? 0 : -5)
            .reverse()
            .map((s, i) => {
              const m = mathSummary(s)
              return (
                <button className="m-topic" key={i} onClick={() => open(v.history.length - 1 - i)}>
                  {modes[s.mode].title} · {date(s.ended!)}
                  <small>
                    {m.correct}/{s.rows.length} right · {m.unseen} unreached
                  </small>
                </button>
              )
            })}
          {v.history.length > 5 && (
            <button className="secondary" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show recent only' : 'Show all rounds'}
            </button>
          )}
        </section>
      )}
      <section className="card m-stack">
        <h2>Learn & practice</h2>
        <small>
          Pick a skill for a quick lesson. Independent answers count toward mastery. Check again
          after a week, then use a timed round to show fluency.
        </small>
        <select
          aria-label="Choose a math skill"
          value={topic ?? ''}
          onChange={(e) => setTopic((e.target.value as Skill) || undefined)}
        >
          <option value="">Choose from {skills.length} skills</option>
          {ordered.map((k) => (
            <option key={k} value={k}>
              {bank[k].title} · {records[k].stage}
            </option>
          ))}
        </select>
        {topic && (
          <div className="m-lesson m-stack">
            <h3>{bank[topic].title}</h3>
            <p>{bank[topic].lesson}</p>
            {topic === 'arrange' && <ArrangementLab />}
            <small>
              {records[topic].clean} independent / {records[topic].tries} attempts ·{' '}
              {records[topic].stage}
            </small>
            <button className="primary" onClick={() => start('focus', [topic])}>
              Practice this skill
            </button>
          </div>
        )}
        <details>
          <summary>All skills & review dates</summary>
          {ordered.map((k) => {
            const p = records[k]
            return (
              <button className="m-topic" key={k} onClick={() => start('focus', [k])}>
                {bank[k].title}
                <small>
                  {p.stage}
                  {p.slow ? ' · Slow' : ''}
                  {p.tries ? ` · ${p.clean}/${p.tries} · ${date(p.due)}` : ''}
                </small>
              </button>
            )
          })}
        </details>
      </section>
      <PaperPlan paper={v.paper} load={load} start={start} />
    </div>
  )
}

function Fan({ slices: k, review }: { slices: number; review: boolean }) {
  const [step, setStep] = useState(0)
  const edges = Array.from({ length: k + 1 }, (_, i) => `${10 + (200 * i) / k},105`)
  const pairs = edges
    .flatMap((_, i) => edges.slice(i + 1).map((_, j) => [i, i + j + 1]))
    .sort((a, b) => a[1] - a[0] - (b[1] - b[0]))
  const [a, b] = pairs[step]
  return (
    <div>
      <svg
        className="m-fan"
        role="img"
        aria-label={`A triangle split from its top vertex into ${k} consecutive slices`}
        viewBox="0 0 220 115"
      >
        {review && <polygon points={`110,8 ${edges[a]} ${edges[b]}`} fill="#f8c883" />}
        <path
          stroke="currentColor"
          fill="none"
          d={'M10 105H210 ' + edges.map((p) => 'M110 8L' + p).join(' ')}
        />
      </svg>
      {review && (
        <label>
          Highlight triangle {step + 1} of {pairs.length}
          <input
            type="range"
            min="1"
            max={pairs.length}
            value={step + 1}
            onChange={(e) => setStep(+e.target.value - 1)}
          />
        </label>
      )}
    </div>
  )
}
function Prompt({ q, review = false }: { q: Problem; review?: boolean }) {
  return (
    <div className="m-prompt">
      <p>{q.prompt}</p>
      {q.equation && (
        <Suspense fallback={null}>
          <Formula tex={q.equation} />
        </Suspense>
      )}
      {q.bars && (
        <table>
          <thead>
            <tr>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <th key={d} scope="col">
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {q.bars.map((b, i) => (
                <td key={i}>{b}</td>
              ))}
            </tr>
          </tbody>
        </table>
      )}
      {q.slices && <Fan key={q.slices} slices={q.slices} review={review} />}
    </div>
  )
}
function Explain({ r, q }: { r: Row; q: Problem }) {
  return (
    <div className="m-stack">
      {r.choice !== null && r.choice !== 0 && (
        <p>
          You chose <b>{q.options[r.choice]}</b>.
        </p>
      )}
      <h3>Answer: {q.options[0]}</h3>
      {r.choice === 1 && q.trap && <p className="difference">{q.trap}</p>}
      <p>{q.solution}</p>
      <small>{bank[r.skill].lesson}</small>
    </div>
  )
}
function Report({ s, start, close }: { s: Run; start: Start; close: () => void }) {
  const m = mathSummary(s),
    timed = !!modes[s.mode].seconds
  const slow = (r: Row) => r.ms > (timed ? 72 : bank[r.skill].target) * 1000
  const retry = s.rows.filter((r) => status(r) !== 'Correct' || slow(r)).map((r) => r.skill)
  const longest = s.rows.reduce((prev, r, i) => (s.rows[prev].ms >= r.ms ? prev : i), 0)
  const answered = m.correct + m.wrong
  return (
    <div className="math m-stack">
      <div className="row">
        <h1>{timed ? 'Pacing report' : 'Practice report'}</h1>
        <button className="secondary" onClick={close}>
          Math home
        </button>
      </div>
      <section className="card m-stack">
        <h2>
          {modes[s.mode].title} · {date(s.ended!)}
        </h2>
        <div className="counts">
          <div>
            <b>
              {m.correct}/{s.rows.length}
            </b>
            Right
          </div>
          <div>
            <b>{answered ? Math.round((100 * m.correct) / answered) + '%' : '—'}</b>Of answered
          </div>
          <div>
            <b>{timed ? m.raw : m.assisted}</b>
            {timed ? 'Raw' : 'With hints'}
          </div>
        </div>
        <div className="v-totals">
          <span>{m.wrong} wrong</span>
          <span>{m.skipped} skipped</span>
          <span>{m.unseen} unreached</span>
          {m.unfinished > 0 && <span>{m.unfinished} unfinished</span>}
          {!timed && <span>{m.assisted} assisted</span>}
        </div>
        {timed && (
          <>
            <p>
              {clock(s.ended! - s.started)} used · {m.returned} answered on return
            </p>
            <small>
              Raw = right − ¼ per wrong. Blanks don’t cost points. Unreached questions don’t affect
              skill levels.
            </small>
          </>
        )}
        <p>
          Most time: #{longest + 1} · {clock(s.rows[longest].ms)} ·{' '}
          {bank[s.rows[longest].skill].title}
        </p>
        {timed && m.over > 0 && (
          <p className="difference">
            You spent {clock(m.over)} beyond the 72-second average on longer questions.{' '}
            {m.over >= 72000
              ? `That’s about ${Math.round(m.over / 72000)} more question slots. `
              : ''}
            If you’re stuck, mark it and move on.
          </p>
        )}
        {!timed && (
          <small>
            Hinted answers and immediate retries are practice, not evidence of long-term recall.
          </small>
        )}
      </section>
      {s.mode === 'today' && (
        <button className="primary" onClick={() => start('short')}>
          Finish with a 6-minute sprint
        </button>
      )}
      {!!retry.length && (
        <button className="secondary" onClick={() => start('focus', retry)}>
          <RotateCcw /> Try fresh variations
        </button>
      )}
      <section className="card m-breakdown">
        <h2>Question by question</h2>
        <small>Active time only. Open a row for the solution.</small>
        {s.rows.map((r, i) => {
          const max = Math.max(72000, s.rows[longest].ms)
          const q = question(r)
          return (
            <details key={i}>
              <summary>
                <span>{clock(r.ms)}</span>#{i + 1} · {status(r)}
                {slow(r) ? ' · Slow' : ''}
                <div className="m-track">
                  <div style={{ width: (r.ms / max) * 100 + '%' }} />
                </div>
              </summary>
              <div className="m-stack">
                <h3>{bank[r.skill].title}</h3>
                {r.firstSeen !== null && (
                  <small>
                    Reached at {clock(r.firstSeen - s.started)} · First visit {clock(r.firstMs)} ·{' '}
                    {r.visits - 1} returns ({clock(r.ms - r.firstMs)}) · {r.changes} changes
                    {r.skipped ? ' · Skipped once' : ''}
                    {r.guessed ? ' · Guessed' : ''}
                    {r.hints ? ' · Used hints' : ''}
                  </small>
                )}
                <Prompt q={q} review />
                <Explain r={r} q={q} />
                <button className="secondary" onClick={() => start('focus', [r.skill])}>
                  Practice this skill
                </button>
              </div>
            </details>
          )
        })}
      </section>
      <button className="primary" onClick={close}>
        Back to Math
      </button>
    </div>
  )
}

function TestButtons({ s, send }: { s: Run; send: Send }) {
  const r = s.rows[s.index]
  const blank = s.rows.findIndex((a, i) => i !== s.index && a.choice === null)
  const last = s.index === s.rows.length - 1
  function finish() {
    const left = s.rows.filter((a) => a.choice === null).length
    if (confirm(`Submit this round with ${left} blank? Answers will be locked.`)) send('finish')
  }
  return (
    <>
      <div className="m-pair">
        <button
          className="secondary"
          disabled={s.index === 0}
          onClick={() => send({ jump: s.index - 1 })}
        >
          Back
        </button>
        {!last ? (
          <button className="primary" onClick={() => send('next')}>
            {r.choice === null ? 'Skip & return' : 'Next'}
          </button>
        ) : blank >= 0 ? (
          <button className="primary" onClick={() => send({ jump: blank })}>
            Return to #{blank + 1}
          </button>
        ) : (
          <button className="primary" onClick={finish}>
            Submit
          </button>
        )}
      </div>
      {r.choice !== null && (
        <div className="v-mark">
          <label className="guess">
            <input type="checkbox" checked={r.guessed} onChange={() => send('guess')} />I guessed
          </label>
          <button className="quiet" onClick={() => send({ choice: null })}>
            Clear answer
          </button>
        </div>
      )}
      <div className="card v-map">
        <small>
          Jump to a question · {s.rows.filter((a) => a.choice !== null).length} answered
        </small>
        <div>
          {s.rows.map((a, i) => {
            const label = a.guessed
              ? 'guessed'
              : a.choice !== null
                ? 'answered'
                : a.skipped
                  ? 'skipped'
                  : 'blank'
            return (
              <button
                key={i}
                aria-current={i === s.index ? 'step' : undefined}
                aria-label={`Question ${i + 1}, ${label}`}
                onClick={() => send({ jump: i })}
              >
                {i + 1}
                {a.guessed || (a.choice === null && a.skipped) ? (
                  <Flag />
                ) : a.choice !== null ? (
                  <Check />
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
      {(!last || blank >= 0) && (
        <button className="quiet" onClick={finish}>
          Submit round
        </button>
      )}
    </>
  )
}
function Round({ s, send }: { s: Run; send: Send }) {
  const [now, setNow] = useState(Date.now)
  const r = s.rows[s.index],
    q = question(r),
    topic = bank[r.skill]
  const mode = modes[s.mode],
    timed = !!mode.seconds
  const ends = deadline(s)
  const coach = s.mode === 'short' || s.mode === 'long'
  const ms = r.ms + activeMs(s, now)
  const reached = s.rows.filter((a) => a.visits).length
  // First-pass target: 22 of the 30 available minutes, scaled to the sprint.
  const passMs = mode.seconds * 1000 * (22 / 30)
  const target = coach
    ? Math.min(s.rows.length, Math.floor(((now - s.started) * s.rows.length) / passMs) + 1)
    : 0
  useEffect(() => {
    function visibility() {
      send(document.hidden ? 'hide' : 'show')
      setNow(Date.now())
    }
    function hide() {
      send('hide')
    }
    visibility()
    const id = setInterval(() => {
      setNow(Date.now())
      if (timed && Date.now() >= ends) send('tick')
    }, 500)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', visibility)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', visibility)
      hide()
    }
  }, [send, ends, timed])
  return (
    <div className="math verbal v-round">
      <div className="row">
        <h1>{mode.title}</h1>
        <span className="position">
          {s.index + 1} of {s.rows.length}
        </span>
        {timed && (
          <b className="v-clock" role="timer">
            <Clock3 />
            {clock(deadline(s) - now)}
          </b>
        )}
      </div>
      <progress aria-label="Questions reached" max={s.rows.length} value={reached} />
      {coach && (
        <div className="m-cue">
          <b>{clock(ms)} here</b> ·{' '}
          {ms >= 75000 && r.choice === null
            ? 'Stuck? Skip this one and return.'
            : reached === s.rows.length
              ? 'Second pass · revisit flags and blanks.'
              : target > reached
                ? `${target - reached} behind first-pass pace. Move on if stuck.`
                : 'On pace · save time for a second pass.'}
        </div>
      )}
      <section className="card question">
        {!timed && (
          <small>
            {r.variation ? 'Fresh variation · ' : ''}
            {s.mode === 'speed'
              ? `${clock(ms)} · Aim for ${topic.target}s`
              : s.mode === 'today' || s.mode === 'strategy'
                ? 'Try it without hints'
                : topic.title}
          </small>
        )}
        <Prompt q={q} review={r.locked} />
      </section>
      {r.locked ? (
        <>
          <section className={'card feedback ' + (r.choice === 0 ? 'correct' : 'miss')}>
            <strong className="result">
              {status(r)} · {clock(r.ms)}
            </strong>
            <Explain r={r} q={q} />
          </section>
          {r.choice !== null && (
            <label className="guess">
              <input type="checkbox" checked={r.guessed} onChange={() => send('guess')} /> I guessed
            </label>
          )}
          <button className="primary" onClick={() => send('next')}>
            {s.index === s.rows.length - 1
              ? 'See results'
              : s.rows[s.index + 1].variation
                ? 'Try a variation'
                : 'Next question'}
            <ArrowRight />
          </button>
        </>
      ) : (
        <>
          <div className="choices">
            {r.order.map((id, i) => (
              <button
                key={id}
                aria-pressed={timed ? r.choice === id : undefined}
                onClick={() => send({ choice: id })}
              >
                <span>{'ABCDE'[i]}</span>
                {q.options[id]}
              </button>
            ))}
          </div>
          {timed ? (
            <TestButtons s={s} send={send} />
          ) : (
            <>
              {r.hints > 0 && (
                <div className="m-lesson" role="status">
                  <p>{topic.lesson}</p>
                  {r.hints === 2 && (
                    <p>
                      <b>First step:</b> {q.hint}
                    </p>
                  )}
                </div>
              )}
              <div className="m-pair">
                <button className="secondary" disabled={r.hints === 2} onClick={() => send('hint')}>
                  {r.hints === 2 ? 'Hints shown' : `Hint ${r.hints + 1}`}
                </button>
                <button className="secondary" onClick={() => send({ choice: null })}>
                  Skip
                </button>
              </div>
            </>
          )}
        </>
      )}
      {!timed && (
        <button className="quiet" onClick={() => send('finish')}>
          End practice
        </button>
      )}
    </div>
  )
}

export default function MathPage({
  state,
  edit,
}: {
  state?: MathState
  edit: (change: (s: Data) => Data) => void
}) {
  const v = state ?? empty
  const [past, setPast] = useState<number>()
  const update = useCallback(
    (fn: (v: MathState) => MathState) =>
      edit((d) => {
        const before = d.math ?? empty,
          next = fn(before)
        return before === next ? d : { ...d, math: next }
      }),
    [edit],
  )
  const send = useCallback((action: Action) => update((m) => mathAct(m, action)), [update])
  const start: Start = (mode, ids) => {
    setPast(undefined)
    update((m) => startMath(m, mode, Date.now(), ids))
  }
  if (v.session) return <Round s={v.session} send={send} />
  const report = past !== undefined ? v.history[past] : v.report ? v.history.at(-1) : undefined
  if (report)
    return (
      <Report
        s={report}
        start={start}
        close={() => {
          setPast(undefined)
          update((m) => ({ ...m, report: false }))
          window.scrollTo(0, 0)
        }}
      />
    )
  return (
    <Home
      v={v}
      start={start}
      load={(paper) => update((m) => ({ ...m, paper }))}
      open={(i) => {
        setPast(i)
        window.scrollTo(0, 0)
      }}
    />
  )
}
