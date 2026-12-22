import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock3,
  Flag,
  RotateCcw,
  BookOpen,
  Target,
} from 'lucide-react'
import type { Data } from './trainer'
import { topics } from './verbalBank'
import {
  act,
  focusIds,
  groups,
  outcome,
  paperGroup,
  readPlan,
  startVerbal,
  verbalStats,
  type Action,
  type Group,
  type Row,
  type VerbalState,
} from './verbal'
import './verbal.css'

type Start = (selection: number[] | 'exam') => void
type Send = (action: Action) => void
type Session = NonNullable<VerbalState['session']>
const empty: VerbalState = { past: [] }

export function VerbalProgress({ v }: { v: VerbalState }) {
  const { targets, latest, mastered, total, secure } = verbalStats(v)
  const breakdown = (words: boolean) => {
    const ids = targets.filter((n) => n <= 30 === words)
    return (
      ids.length > 0 && (
        <p>
          {words ? 'Synonyms' : 'Analogies'}{' '}
          <b>
            {ids.filter((n) => mastered.has(n)).length} / {ids.length} secure
          </b>
        </p>
      )
    )
  }
  return (
    <section className="card">
      <h2>Verbal practice</h2>
      <p>
        Targets tried{' '}
        <b>
          {targets.filter((n) => latest.has(n)).length} / {total}
        </b>
      </p>
      {breakdown(true)}
      {breakdown(false)}
      <small>
        {secure} secure after two correct answers in a row without guessing, one on each version.
        Separate from word reviews.
      </small>
    </section>
  )
}

function StudyLink({ load }: { load: (plan: string) => void }) {
  const [link, setLink] = useState('')
  const hash = link.trim().split('#')[1]
  const plan = hash && readPlan('#' + hash)
  return (
    <details className="card v-notes">
      <summary>Use a study link</summary>
      <p>
        If you opened the link in another browser, paste it here to load the same paper review. Your
        practice history stays on this device.
      </p>
      <input
        type="text"
        aria-label="Paste study link"
        autoComplete="off"
        spellCheck={false}
        placeholder="Paste study link"
        value={link}
        onChange={(e) => setLink(e.target.value)}
      />
      <button className="secondary" disabled={!plan} onClick={() => plan && load(plan)}>
        Load plan
      </button>
    </details>
  )
}

function VerbalHome({
  v,
  start,
  load,
}: {
  v: VerbalState
  start: Start
  load: (plan: string) => void
}) {
  const [group, select] = useState<Group>()
  const { targets, latest, mastered, secure, total, extra } = verbalStats(v)
  const ids = group ? targets.filter((n) => paperGroup(v.plan, n) === group) : targets
  const remaining = ids.filter((n) => !mastered.has(n))
  const newTrouble = group ? 0 : extra.length
  const size = Math.min(10, remaining.length + newTrouble || ids.length)
  const words = ids.filter((n) => n <= 30).length
  return (
    <div className="verbal hub">
      <section className="card v-hero">
        <p className="v-kicker">SSAT Upper Level · Section 3</p>
        <h1>Verbal practice</h1>
        <p>
          {secure} of {total} targets secure
        </p>
        <progress aria-label="Secure targets" value={secure} max={total} />
        <img src={import.meta.env.BASE_URL + 'trail.svg'} alt="" />
      </section>
      {!v.plan && <StudyLink load={load} />}
      <section className="card v-plan">
        <h2>
          <Target />
          {v.plan ? 'Your paper review' : 'Focus practice'}
        </h2>
        {v.plan && (
          <>
            <p>Choose a group or mix all three. Guessed means you got it right but weren’t sure.</p>
            <div className="v-groups" role="group" aria-label="Paper results">
              {([undefined, 'm', 's', 'g'] as const).map((key) => {
                const count = key
                  ? targets.filter((n) => paperGroup(v.plan, n) === key).length
                  : total
                return (
                  <button
                    key={key ?? 'all'}
                    disabled={!count}
                    aria-pressed={key === group}
                    onClick={() => select(key)}
                  >
                    <b>{count}</b>
                    {key ? groups[key] : 'All'}
                  </button>
                )
              })}
            </div>
          </>
        )}
        <div>
          <p>
            <b>
              {words} synonyms · {ids.length - words} analogies
            </b>
          </p>
          <small>
            Get both versions right without guessing to secure a skill. See why after each answer.
            {newTrouble > 0 && ' Your mix also includes new misses from the full section.'}
          </small>
        </div>
        <button className="primary" onClick={() => start(focusIds(v, group))}>
          Start practice · {size} {size === 1 ? 'question' : 'questions'}
          <ArrowRight />
        </button>
      </section>
      <section className="card v-plan">
        <h2>
          <Clock3 />
          Full section
        </h2>
        <p>
          30 synonyms, then 30 analogies. Change answers or flag guesses before you submit. The
          clock keeps running, even if you leave.
        </p>
        <button className="secondary" onClick={() => start('exam')}>
          Start full section · 30 min
          <ArrowRight />
        </button>
      </section>
      <details className="card v-notes">
        <summary>
          <BookOpen />
          Study notes · {ids.length} skills
        </summary>
        <small>Numbers match your paper. Open a skill to unpack tricky words.</small>
        {ids.map((n) => {
          const t = topics[n - 1]
          const last = latest.get(n)
          const key = paperGroup(v.plan, n)
          return (
            <details key={n}>
              <summary>
                #{n} · {t.forms[0].prompt}
              </summary>
              <small>
                {key && 'Paper: ' + groups[key] + ' · '}
                {mastered.has(n) ? 'Secure' : last ? 'Last try: ' + outcome(last) : 'Not tried yet'}
              </small>
              <p>{t.forms[0].why}</p>
              <p>{t.notes}</p>
              <button className="secondary" onClick={() => start([n])}>
                Practice this skill
                <ArrowRight />
              </button>
            </details>
          )
        })}
      </details>
    </div>
  )
}

function Explanation({ row }: { row: Row }) {
  const t = topics[row.n - 1]
  const f = t.forms[row.form]
  return (
    <>
      <h3>{f.options[0]}</h3>
      <p>{f.why}</p>
      {row.choice !== null && row.choice !== 0 && (
        <p className="difference">
          You chose <b>{f.options[row.choice]}</b>.
        </p>
      )}
      <p className="example">
        <b>Word notes</b> · {t.notes}
      </p>
    </>
  )
}

function Results({ session, start, close }: { session: Session; start: Start; close: () => void }) {
  const rows = session.rows
  const correct = rows.filter((r) => r.choice === 0).length
  const revisit = rows.filter((r) => outcome(r) !== 'Confident')
  const count = (label: string) => rows.filter((r) => outcome(r) === label).length
  const report = (list: Row[]) =>
    list.map((r) => (
      <details className="v-detail" key={r.n}>
        <summary>
          <span>{outcome(r)}</span>#{r.n} · {topics[r.n - 1].forms[r.form].prompt}
        </summary>
        <Explanation row={r} />
      </details>
    ))
  return (
    <div className="summary verbal">
      <section className="card recap">
        <img src={import.meta.env.BASE_URL + 'fox.svg'} alt="" width="56" />
        <h1>
          {correct} of {rows.length} correct
        </h1>
        <p>{count('Confident')} without guessing</p>
        <div className="v-totals">
          <span>{count('Missed')} missed</span>
          <span>{count('Skipped')} skipped</span>
          <span>{count('Guessed')} guessed right</span>
        </div>
        {session.deadline && (
          <small>
            Synonyms {rows.slice(0, 30).filter((r) => r.choice === 0).length}/30 · Analogies{' '}
            {rows.slice(30).filter((r) => r.choice === 0).length}/30
          </small>
        )}
      </section>
      {revisit.length > 0 && (
        <button className="primary" onClick={() => start(revisit.map((r) => r.n))}>
          <RotateCcw />
          {revisit.length === 1
            ? 'Retry with a new question'
            : 'Retry ' + Math.min(10, revisit.length) + ' with new questions'}
        </button>
      )}
      <button className="secondary" onClick={close}>
        Back to verbal practice
      </button>
      <section className="card revisit">
        <h2>Review answers</h2>
        {report(revisit)}
        {report(rows.filter((r) => outcome(r) === 'Confident'))}
      </section>
    </div>
  )
}

function Countdown({ deadline, send }: { deadline: number; send: Send }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    function update() {
      const time = Date.now()
      if (time >= deadline) send('tick')
      else setNow(time)
    }
    update()
    const timer = setInterval(update, 500)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [deadline, send])
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000))
  return (
    <b role="timer" className="v-clock">
      <Clock3 />
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </b>
  )
}

function ExamNav({ session: s, send }: { session: Session; send: Send }) {
  const blanks = s.rows.filter((r) => r.choice === null).length
  function submit() {
    if (
      confirm(
        'Submit this section? ' + blanks + ' unanswered. You won’t be able to change your answers.',
      )
    )
      send('finish')
  }
  const last = s.index === s.rows.length - 1
  return (
    <>
      <div className="v-controls">
        <button
          className="secondary"
          disabled={!s.index}
          onClick={() => send({ jump: s.index - 1 })}
        >
          <ArrowLeft />
          Back
        </button>
        <button className="primary" onClick={() => (last ? submit() : send('next'))}>
          {last ? 'Submit' : s.rows[s.index].choice === null ? 'Skip' : 'Next'}
          <ArrowRight />
        </button>
      </div>
      <details className="card v-map">
        <summary>Jump to question · {blanks} blank</summary>
        <small>Flag = guessed · Check = answered</small>
        <div>
          {s.rows.map((r, i) => (
            <button
              key={r.n}
              aria-current={s.index === i ? 'step' : undefined}
              aria-label={
                'Question ' +
                r.n +
                ', ' +
                (r.guessed ? 'guessed' : r.choice === null ? 'blank' : 'answered')
              }
              onClick={() => send({ jump: i })}
            >
              {r.n}
              {r.guessed ? <Flag /> : r.choice !== null ? <Check /> : null}
            </button>
          ))}
        </div>
      </details>
      {!last && (
        <button className="quiet" onClick={submit}>
          Finish early
        </button>
      )}
    </>
  )
}

export default function Verbal({
  state,
  edit,
}: {
  state?: VerbalState
  edit: (change: (s: Data) => Data) => void
}) {
  const v = state ?? empty
  const s = v.session
  const send = useCallback(
    (action: Action) => {
      edit((d) => {
        const next = act(d.verbal ?? empty, action)
        return next === d.verbal ? d : { ...d, verbal: next }
      })
    },
    [edit],
  )
  const start: Start = (selection) =>
    edit((d) => ({ ...d, verbal: startVerbal(d.verbal ?? empty, selection) }))
  function close() {
    edit((d) => {
      const current = d.verbal!
      const saved = current.session?.phase === 'feedback' ? act(current, 'next') : current
      return { ...d, verbal: { ...saved, session: undefined } }
    })
  }
  if (!s)
    return (
      <VerbalHome
        v={v}
        start={start}
        load={(plan) => edit((d) => ({ ...d, verbal: { ...v, plan } }))}
      />
    )
  if (s.phase === 'done') return <Results session={s} start={start} close={close} />
  const row = s.rows[s.index]
  const f = topics[row.n - 1].forms[row.form]
  const feedback = s.phase === 'feedback'
  const key = paperGroup(v.plan, row.n)
  const word = row.n <= 30
  return (
    <div className="verbal v-round">
      <div className="row">
        <h1>{word ? 'Synonyms' : 'Analogies'}</h1>
        <span className="position">
          <b>{s.index + 1}</b> of {s.rows.length}
        </span>
        {s.deadline && <Countdown deadline={s.deadline} send={send} />}
      </div>
      <progress aria-label="Section progress" max={s.rows.length} value={s.index + 1} />
      <section className="card question">
        {!s.deadline && (
          <small>
            Paper #{row.n}
            {key && ' · ' + groups[key]}
          </small>
        )}
        <h2 className="analogy">{word ? f.prompt.toUpperCase() : f.prompt}</h2>
        {!feedback && (
          <p className="question-prompt">
            {word
              ? 'Choose the closest synonym.'
              : 'Which pair has the same relationship, in the same order?'}
          </p>
        )}
      </section>
      {feedback ? (
        <section className={'card feedback ' + (row.choice === 0 ? 'correct' : 'miss')}>
          <strong className="result">
            {row.choice === 0 ? (
              <>
                <CircleCheck />
                Correct
              </>
            ) : row.choice === null ? (
              <>
                <CircleMinus />
                Skipped
              </>
            ) : (
              <>
                <CircleX />
                Not quite
              </>
            )}
          </strong>
          <Explanation row={row} />
        </section>
      ) : (
        <div className="choices">
          {row.order.map((id, i) => (
            <button
              key={id}
              aria-pressed={s.deadline ? row.choice === id : undefined}
              onClick={() => send({ choice: id })}
            >
              <span>{'ABCDE'[i]}</span>
              {f.options[id]}
            </button>
          ))}
        </div>
      )}
      {row.choice !== null && (
        <div className="v-mark">
          <label className="guess">
            <input type="checkbox" checked={row.guessed} onChange={() => send('guess')} /> I guessed
          </label>
          {s.deadline && (
            <button className="quiet" onClick={() => send({ choice: null })}>
              Clear answer
            </button>
          )}
        </div>
      )}
      {s.deadline ? (
        <ExamNav session={s} send={send} />
      ) : (
        <>
          {feedback ? (
            <button className="primary" onClick={() => send('next')}>
              {s.index === s.rows.length - 1 ? 'See results' : 'Next question'}
              <ArrowRight />
            </button>
          ) : (
            <button className="secondary" onClick={() => send({ choice: null })}>
              Skip
            </button>
          )}
          <button className="quiet" onClick={close}>
            End practice
          </button>
        </>
      )}
    </div>
  )
}
