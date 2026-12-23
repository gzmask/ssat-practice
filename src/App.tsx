import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Target,
  BookOpen,
  ChartNoAxesColumn,
  Calculator,
  Check,
  CircleCheck,
  CircleHelp,
  CircleMinus,
  CircleX,
  Eye,
  Pause,
  RotateCcw,
  Settings,
  Sparkles,
  Waypoints,
  ChevronRight,
  Layers,
  Play,
  Download,
  Upload,
  ListPlus,
  CloudOff,
} from 'lucide-react'
import { bySense, byAnalogy, senses } from './content'
import {
  ActiveClock,
  advance,
  allowance,
  begin,
  current,
  due,
  gradeSelf,
  guess,
  respond,
  reveal,
  stats,
  type Data,
  type Level,
  type Mode,
  type Round,
} from './trainer'
import { backup, restore, save } from './store'

import Verbal, { VerbalProgress } from './VerbalPage'
import { readPlan } from './verbal'
import { readMathPlan } from './math'

const MathPage = lazy(() => import('./MathPage'))
const MathProgress = lazy(() => import('./MathPage').then((m) => ({ default: m.MathProgress })))

type Page = 'Practice' | 'Verbal' | 'Math' | 'Progress' | 'Settings'
type Update = (s: Data) => Data
type Edit = (change: Update) => void
type SessionProps = { s: Data; r: Round; edit: Edit }
type Start = (mode: Mode, focus?: string[]) => void
const pages = [
  ['Practice', BookOpen],
  ['Verbal', Target],
  ['Math', Calculator],
  ['Progress', ChartNoAxesColumn],
  ['Settings', Settings],
] as const
const labels: Record<Mode, string> = {
  check: 'Try 10 words',
  practice: 'Synonym practice',
  review: 'Review due words',
  learn: 'Learn new words',
  free: 'Unscored practice',
  analogy: 'Practice analogies',
}
const levels = [
  ['known', 'Knew it', Check],
  ['unsure', 'Unsure', CircleHelp],
  ['new', 'New', Sparkles],
] as const

function Header({ page, go }: { page: Page; go: (p: Page) => void }) {
  return (
    <header>
      <div className="bar">
        <button className="brand" onClick={() => go('Practice')} aria-label="Wordtrail home">
          <img width="40" height="40" src={import.meta.env.BASE_URL + 'fox.svg'} alt="" />
          Wordtrail
        </button>
        <nav aria-label="Main">
          {pages.map(([p, Icon]) => (
            <button key={p} onClick={() => go(p)} aria-current={p === page ? 'page' : undefined}>
              <Icon />
              {p}
            </button>
          ))}
        </nav>
        <div className="profile" role="img" aria-label="Maia">
          M
        </div>
      </div>
    </header>
  )
}
function Landscape() {
  return (
    <img
      className="landscape"
      src={import.meta.env.BASE_URL + 'trail.svg'}
      alt=""
      draggable={false}
    />
  )
}
function Meter({ r }: { r: Round }) {
  const index = r.index + Number(!r.feedback)
  return (
    <div className="meter">
      <div className="row">
        <h1>
          {r.mode === 'check' && r.queue.length < 10
            ? 'Try ' + r.queue.length + ' words'
            : labels[r.mode]}
        </h1>
        <span className="position">
          <b>{index}</b> of {r.queue.length}
        </span>
      </div>
      <div className="segments" aria-hidden>
        {r.queue.map((q, i) => (
          <i className={i < index ? 'filled' : ''} key={q.itemId} />
        ))}
      </div>
    </div>
  )
}
function Term({ id, upper = false }: { id: string; upper?: boolean }) {
  const w = bySense[id]
  const term = upper ? w.lemma.toUpperCase() : w.lemma
  return (
    <h2
      className={'term' + (upper ? ' upper' : '')}
      style={{ '--length': term.length } as CSSProperties}
    >
      {term}
    </h2>
  )
}
function Flashcard({ s, r, edit }: SessionProps) {
  const w = bySense[current(s).senseId!]
  return (
    <>
      <div className="stack">
        <section className={'card flash ' + (r.revealed ? 'back' : 'front')}>
          <span className="tag">{w.pos}</span>
          <Term id={w.id} />
          {!r.revealed ? (
            <>
              <p className="prompt">Can you say a synonym?</p>
              {w.cue && <p className="cue">Context: {w.cue}</p>}
              <Landscape />
            </>
          ) : (
            <div className="meaning">
              <p>{w.gloss}</p>
              <div className="pills">
                {w.synonyms.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
              <p className="example">{w.example}</p>
            </div>
          )}
        </section>
      </div>
      {r.revealed ? (
        <div className="grade">
          <p>How did you do?</p>
          <div>
            {levels.map(([level, label, Icon]) => (
              <button
                key={level}
                className={level}
                onClick={() => edit((d) => gradeSelf(d, level))}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button className="primary" onClick={() => edit(reveal)}>
          <Eye />
          Reveal meaning
        </button>
      )}
    </>
  )
}
function Question({ s, r, edit, clock }: SessionProps & { clock: () => number }) {
  const item = current(s)
  const w = item.senseId ? bySense[item.senseId] : null
  const pair = byAnalogy[item.id]
  const option = (id: string) => item.options.find((o) => o.id === id)!
  const a = r.feedback ? s.attempts.at(-1) : undefined
  function choose(id: string | null) {
    const ms = clock()
    edit((d) => respond(d, id, ms))
  }
  return (
    <div className="quiz">
      <section className="card question">
        {w ? (
          <>
            <Term id={w.id} upper />
            <p className="context">
              {w.pos}
              {w.cue ? ' · ' + w.cue : ''}
            </p>
          </>
        ) : (
          <h2 className="analogy">
            {pair.from} <small>is to</small> {pair.to}
            <br />
            <small>as</small> {pair.stem} <small>is to</small> {a ? pair.key : '____'}
          </h2>
        )}
        {!a ? (
          <p className="question-prompt">
            {w ? 'Choose the closest synonym.' : 'Complete the analogy.'}
          </p>
        ) : null}
      </section>
      {!a ? (
        <>
          <div className="choices">
            {r.queue[r.index].order.map((id, i) => (
              <button key={id} onClick={() => choose(id)}>
                <span>{'ABCDE'[i]}</span>
                {option(id).text}
              </button>
            ))}
          </div>
          <button className="secondary" onClick={() => choose(null)}>
            <CircleHelp />I don’t know
          </button>
        </>
      ) : (
        <>
          <section className={'card feedback ' + (a.correct ? 'correct' : 'miss')}>
            <strong className="result">
              {a.correct ? (
                <>
                  <CircleCheck />
                  Correct
                </>
              ) : a.choice ? (
                <>
                  <CircleX />
                  Not quite
                </>
              ) : (
                <>
                  <CircleMinus />
                  Skipped
                </>
              )}
            </strong>
            <h3>{w ? option(item.key).text : pair.relation}</h3>
            {w ? (
              <>
                <p>{w.gloss}</p>
                {a.choice && !a.correct && (
                  <p className="difference">
                    “<b>{option(a.choice).text}</b>” means {option(a.choice).explanation}.
                  </p>
                )}
                <p className="example">{w.example}</p>
              </>
            ) : (
              <>
                <p>{pair.explanation}</p>
                {a.choice && !a.correct && (
                  <p className="difference">
                    You chose <b>{option(a.choice).text}</b>. The answer is <b>{pair.key}</b>.
                  </p>
                )}
              </>
            )}
          </section>
          {a.choice && (
            <label className="guess">
              <input type="checkbox" checked={a.guessed} onChange={() => edit(guess)} /> I guessed
            </label>
          )}
          <button className="primary" onClick={() => edit(advance)}>
            {r.index === r.queue.length ? 'See results' : 'Next question'}
            <ArrowRight />
          </button>
        </>
      )}
    </div>
  )
}
function Summary({ s, r, edit, start }: SessionProps & { start: Start }) {
  const checked = r.mode === 'check'
  const counts = (level: Level) => r.queue.filter((q) => s.ratings[q.senseId!] === level).length
  const answers = s.attempts.slice(-r.queue.length)
  const revisit = answers.filter((a) => !a.correct || a.guessed || a.rating === 2)
  const total = answers.filter((a) => a.correct).length
  const size = Math.min(5, allowance(s), r.queue.filter((q) => !s.cards[q.senseId!]).length)
  const analogy = r.mode === 'analogy'
  const retry = checked || analogy ? [] : revisit.map((a) => a.senseId!)
  return (
    <div className="summary">
      <section className="card recap">
        <img src={import.meta.env.BASE_URL + 'fox.svg'} alt="" width="64" />
        <h1>{checked ? 'Quick check complete' : total + ' of ' + answers.length + ' correct'}</h1>
        {checked ? (
          <div className="counts">
            {levels.map(([l, label]) => (
              <div key={l}>
                <b>{counts(l)}</b>
                {label}
              </div>
            ))}
          </div>
        ) : (
          <p>
            {r.mode === 'free'
              ? 'Unscored · Your schedule hasn’t changed.'
              : analogy
                ? 'Analogies · Your word reviews are separate.'
                : 'Your next word reviews are scheduled.'}
          </p>
        )}
      </section>
      {checked ? (
        <p>
          {size
            ? counts('unsure') + counts('new')
              ? 'Start with the words you’re less sure about.'
              : 'Let’s check those words with a few questions.'
            : allowance(s)
              ? 'These words are already on your review schedule.'
              : 'No more new words today. You can still practice without a score.'}
        </p>
      ) : (
        <section className="card revisit">
          <h2>{analogy ? 'Analogies to revisit' : 'Words to revisit'}</h2>
          {revisit.length ? (
            revisit.map((a) => {
              const w = a.senseId ? bySense[a.senseId] : null
              const pair = byAnalogy[a.itemId]
              return (
                <details key={a.id}>
                  <summary>
                    {w ? w.lemma : pair.from + ' : ' + pair.to}
                    <span>
                      {a.guessed
                        ? 'Guessed'
                        : !a.correct
                          ? a.choice
                            ? 'Missed'
                            : 'Skipped'
                          : 'More time'}
                    </span>
                  </summary>
                  <p>{w ? w.synonyms.join(' · ') : pair.explanation}</p>
                  {w && <p>{w.gloss}</p>}
                </details>
              )
            })
          ) : (
            <p>Nothing to revisit this round.</p>
          )}
        </section>
      )}
      {checked && size > 0 ? (
        <button className="primary" onClick={() => start('practice')}>
          Practice {size} {size === 1 ? 'word' : 'words'}
          <ArrowRight />
        </button>
      ) : null}
      {retry.length > 0 && (
        <button className="primary" onClick={() => start('free', retry)}>
          <RotateCcw />
          Try these again · Unscored
        </button>
      )}
      {checked && !size && (
        <button
          className="primary"
          onClick={() =>
            start(
              'free',
              r.queue.map((q) => q.senseId!),
            )
          }
        >
          Practice unscored
          <ArrowRight />
        </button>
      )}
      <button
        className={checked || retry.length ? 'quiet' : 'primary'}
        onClick={() => edit((d) => ({ ...d, round: null, paused: false }))}
      >
        Back to practice
        <ArrowRight />
      </button>
    </div>
  )
}

function Hub({ s, edit, start, go }: { s: Data; edit: Edit; start: Start; go: (p: Page) => void }) {
  const count = due(s).length
  const next = Math.min(...Object.values(s.cards).map((c) => +c.due))
  const remaining = allowance(s)
  const unchecked = senses.filter((w) => !s.ratings[w.id]).length
  const r = s.round
  function action(
    title: string,
    detail: string,
    Icon: typeof BookOpen,
    run: () => void,
    disabled = false,
  ) {
    return (
      <button className="action card" key={title} onClick={run} disabled={disabled}>
        <span className="tile">
          <Icon />
        </span>
        <span>
          <b>{title}</b>
          <small>{detail}</small>
        </span>
        <ChevronRight />
      </button>
    )
  }
  return (
    <section className="hub">
      <div className="card welcome">
        <h1>Hi, Maia</h1>
        <p>SSAT Upper Level · Vocabulary</p>
        <Landscape />
      </div>
      {r && (
        <button className="primary" onClick={() => edit((d) => ({ ...d, paused: false }))}>
          <Play />
          Resume {r.mode === 'check' ? 'quick check' : labels[r.mode].toLowerCase()}
        </button>
      )}
      {action('Math Coach', 'Daily skills, transfer check and timed sections', Calculator, () =>
        go('Math'),
      )}
      {action('Verbal practice', 'Focus drills or a 30-minute section', Target, () => go('Verbal'))}
      {action(
        labels.review,
        count
          ? count + ' ready now'
          : Number.isFinite(next)
            ? 'Next review ' +
              new Date(next).toLocaleString('en-US', {
                weekday: 'short',
                hour: 'numeric',
                minute: '2-digit',
                month: 'short',
                day: 'numeric',
              })
            : 'No words due yet',
        RotateCcw,
        () => start('review'),
        !count,
      )}
      {!count &&
        action('Extra practice', 'Unscored · No changes to your schedule', Sparkles, () =>
          start('free'),
        )}
      {action(
        labels.learn,
        remaining
          ? remaining + ' new ' + (remaining === 1 ? 'word' : 'words') + ' available today'
          : senses.length === Object.keys(s.cards).length
            ? 'All words introduced'
            : 'Daily limit reached',
        BookOpen,
        () => start('learn'),
        !remaining,
      )}
      {action(labels.analogy, '10 questions · Find the relationship', Waypoints, () =>
        start('analogy'),
      )}
      {unchecked > 0 &&
        action('Quick check', 'Try ' + Math.min(10, unchecked) + ' more words', Layers, () =>
          start('check'),
        )}
      {action('Progress', 'See your accuracy and recall', ChartNoAxesColumn, () => go('Progress'))}
    </section>
  )
}

function Progress({ s }: { s: Data }) {
  const m = stats(s)
  const score = ([good, n]: readonly number[]) =>
    n ? good + ' / ' + n + ' (' + Math.round((good / n) * 100) + '%)' : 'No data yet'
  return (
    <div className="report">
      <h1>Progress</h1>
      {s.math && (
        <Suspense fallback={null}>
          <MathProgress state={s.math} />
        </Suspense>
      )}
      {s.verbal && <VerbalProgress v={s.verbal} />}
      <section className="card">
        <h2>Word collection</h2>
        <p>
          Quick check coverage{' '}
          <b>
            {Object.keys(s.ratings).length} / {senses.length}
          </b>
        </p>
        <p>
          Words in review <b>{Object.keys(s.cards).length}</b>
        </p>
        <p>
          Due now <b>{due(s).length}</b>
        </p>
      </section>
      <section className="card">
        <h2>First-attempt accuracy</h2>
        <p>
          Synonyms <b>{score(m.synonyms)}</b>
        </p>
        <p>
          Analogies <b>{score(m.analogies)}</b>
        </p>
        <p>
          Median correct time{' '}
          <b>{m.median === null ? 'No data yet' : (m.median / 1000).toFixed(1) + 's'}</b>
        </p>
        <small>
          Accuracy uses the first scored answer to each word or analogy. Time includes all correct
          scored answers.
        </small>
      </section>
      <section className="card">
        <h2>Next-day recall</h2>
        <p>
          Remembered <b>{score(m.recall)}</b>
        </p>
        <small>
          First try on the day after learning a word. Only counts words you reviewed that day.
        </small>
      </section>
      <section className="card">
        <h2>Most confused pairs</h2>
        {m.pairs.length ? (
          m.pairs.map((p) => (
            <details key={p.term + p.choice}>
              <summary>
                {p.term} → {p.choice}
                <span>{p.count}×</span>
              </summary>
              <small>
                {p.term}: {senses.find((w) => w.lemma === p.term)?.gloss}
              </small>
            </details>
          ))
        ) : (
          <p>No data yet</p>
        )}
      </section>
    </div>
  )
}

function SettingsPage({ s, edit }: { s: Data; edit: Edit }) {
  const [notice, setNotice] = useState('')
  const [cached, setCached] = useState(false)
  useEffect(() => {
    if (import.meta.env.PROD && 'serviceWorker' in navigator)
      navigator.serviceWorker.ready.then(() => setCached(true))
  }, [])
  function setting(name: 'limit' | 'seconds', label: string, min: number, max: number) {
    return (
      <label>
        {label}
        <select
          value={s.settings[name]}
          onChange={(e) => {
            const value = Number(e.target.value)
            edit((d) => ({ ...d, settings: { ...d.settings, [name]: value } }))
          }}
        >
          {Array.from({ length: max - min + 1 }, (_, i) => (
            <option key={i}>{i + min}</option>
          ))}
        </select>
      </label>
    )
  }
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([backup(s)], { type: 'application/json' }))
    link.download = 'wordtrail-' + new Date().toISOString().slice(0, 10) + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  async function upload(file: File) {
    try {
      const next = restore(await file.text())
      if (
        confirm(
          'Replace all progress and drafts on this device with the backup (' +
            (next.attempts.length +
              (next.verbal?.past.length ?? 0) +
              (next.math?.history.reduce((n, s) => n + s.rows.length, 0) ?? 0)) +
            ' practice records)? This cannot be undone.',
        )
      ) {
        edit(() => next)
        setNotice('Backup restored.')
      }
    } catch {
      setNotice('Invalid or unsupported backup. Nothing was replaced.')
    }
  }
  const draft = s.draft.split(/\r?\n/).filter((w) => w.trim())
  return (
    <div className="settings">
      <h1>Settings</h1>
      <section className="card">
        <h2>Practice</h2>
        {setting('limit', 'Daily new words', 5, 15)}
        {setting('seconds', 'Thinking time (seconds)', 1, 60)}
        <small>
          Take as long as you need. Correct answers after this time and guesses come back sooner.
          Changes apply to new answers.
        </small>
      </section>
      <section className="card">
        <h2>
          <ListPlus />
          Draft word list
        </h2>
        <p>
          Paste one word per line. Drafts stay out of practice until they have reviewed definitions
          and questions.
        </p>
        <textarea
          aria-label="Draft word list"
          placeholder="One word per line"
          value={s.draft}
          maxLength={50000}
          onChange={(e) => {
            const draft = e.target.value
            edit((d) => ({ ...d, draft }))
          }}
        />
        <small>
          {draft.length} draft {draft.length === 1 ? 'word' : 'words'} · Saved on this device
        </small>
      </section>
      <section className="card">
        <h2>
          <CloudOff />
          On this device
        </h2>
        <p>
          {cached
            ? 'Ready for offline practice.'
            : 'Offline mode needs a production build on HTTPS or localhost.'}{' '}
          Save a backup before changing browsers or clearing site data.
        </p>
        {import.meta.env.PROD && 'serviceWorker' in navigator && (
          <a className="secondary" href={import.meta.env.BASE_URL + 'upgrade/'}>
            Update Wordtrail
          </a>
        )}
        <div className="files">
          <button className="secondary" onClick={download}>
            <Download />
            Save backup
          </button>
          <label className="secondary">
            <Upload />
            Restore
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void upload(file)
              }}
            />
          </label>
        </div>
        <small role="status">{notice}</small>
      </section>
    </div>
  )
}

export default function App({ initial }: { initial: Data }) {
  const [page, setPage] = useState<Page>(
    location.hash === '#math' ? 'Math' : location.hash === '#verbal' ? 'Verbal' : 'Practice',
  )
  const [s, render] = useState(initial)
  const [error, setError] = useState('')
  const state = useRef(initial)
  const writes = useRef(Promise.resolve(initial))
  const edit: Edit = useCallback((change) => {
    const next = change(state.current)
    if (next === state.current) return
    state.current = next
    render(next)
    writes.current = writes.current.then((prev) => save(prev, next))
    writes.current.catch((e) =>
      setError(e instanceof Error ? e.message : 'Could not save progress.'),
    )
  }, [])
  const r = s.round
  const active = page === 'Practice' && r && !s.paused
  const complete = r && r.index === r.queue.length && !r.feedback
  const timed = active && !complete && r.mode !== 'check' && !r.feedback
  const verbalSession = s.verbal?.session
  const step = [
    page,
    active ? r.mode : 'home',
    r?.index,
    r?.revealed,
    r?.feedback,
    verbalSession?.index,
    verbalSession?.phase,
    s.math?.session?.index,
    s.math?.session?.rows[s.math.session.index].locked,
    s.math?.report,
  ].join('-')
  const main = useRef<HTMLElement>(null)
  const clock = useRef(new ActiveClock())
  const checkpoint = useCallback(() => {
    clock.current.pause()
    const elapsed = clock.current.read()
    edit((d) => (d.round ? { ...d, round: { ...d.round, elapsed } } : d))
  }, [edit])
  useLayoutEffect(() => {
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    if (!timed) return
    const c = new ActiveClock(state.current.round!.elapsed)
    clock.current = c
    if (document.hidden) c.pause()
    const visibility = () => (document.hidden ? checkpoint() : c.resume())
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', checkpoint)
    window.addEventListener('pageshow', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', checkpoint)
      window.removeEventListener('pageshow', visibility)
    }
  }, [step, timed, checkpoint])
  const [, tick] = useState(0)
  useEffect(() => {
    if (active) return
    const id = setInterval(() => tick((n) => n + 1), 10000)
    return () => clearInterval(id)
  }, [active])
  useEffect(() => {
    // Opening a study link in an existing tab changes only the fragment.
    function openPlan() {
      const paper = readMathPlan(location.hash)
      if (paper || location.hash === '#math') {
        if (timed) checkpoint()
        if (paper) {
          edit((d) => ({ ...d, math: { history: [], ...d.math, paper } }))
          history.replaceState(null, '', '#math')
        }
        setPage('Math')
        return
      }
      const plan = readPlan(location.hash)
      if (!plan && location.hash !== '#verbal') return
      if (timed) checkpoint()
      if (plan) {
        edit((d) => ({ ...d, verbal: { ...d.verbal, past: d.verbal?.past ?? [], plan } }))
        history.replaceState(null, '', '#verbal')
      }
      setPage('Verbal')
    }
    window.addEventListener('hashchange', openPlan)
    return () => window.removeEventListener('hashchange', openPlan)
  }, [checkpoint, edit, timed])
  function go(p: Page) {
    if (active) {
      if (timed) checkpoint()
      edit((d) =>
        complete && r.mode !== 'check'
          ? { ...d, round: null, paused: false }
          : { ...d, paused: true },
      )
    }
    if (p === 'Verbal' || p === 'Math' || ['#verbal', '#math'].includes(location.hash))
      history.replaceState(
        null,
        '',
        p === 'Verbal' ? '#verbal' : p === 'Math' ? '#math' : location.pathname,
      )
    setPage(p)
  }
  const start: Start = (mode, focus) => {
    if (
      r &&
      !complete &&
      !confirm(
        'Start a different round? Your answers are saved, but the remaining questions will change.',
      )
    )
      return
    edit((d) => begin(d, mode, Math.random, focus))
  }
  let content: ReactNode
  if (error)
    content = (
      <section className="card error" role="alert">
        <h1>Couldn’t save your progress</h1>
        <p>{error}</p>
        <button className="primary" onClick={() => location.reload()}>
          Reload saved progress
        </button>
      </section>
    )
  else if (page === 'Math')
    content = (
      <Suspense fallback={<p>Opening Math Coach…</p>}>
        <MathPage state={s.math} edit={edit} />
      </Suspense>
    )
  else if (page === 'Verbal') content = <Verbal state={s.verbal} edit={edit} />
  else if (page === 'Progress') content = <Progress s={s} />
  else if (page === 'Settings') content = <SettingsPage s={s} edit={edit} />
  else if (!active) content = <Hub s={s} edit={edit} go={go} start={start} />
  else if (complete) content = <Summary s={s} r={r} edit={edit} start={start} />
  else
    content = (
      <div className={'round ' + (r.mode === 'check' ? 'diagnostic' : '')}>
        <Meter r={r} />
        {r.mode === 'check' ? (
          <Flashcard s={s} r={r} edit={edit} />
        ) : (
          <Question s={s} r={r} edit={edit} clock={() => clock.current.read()} />
        )}
        <button className="quiet pause" onClick={() => go('Practice')}>
          <Pause />
          Pause session
        </button>
      </div>
    )
  return (
    <>
      <Header page={page} go={go} />
      <main tabIndex={-1} ref={main}>
        {content}
        {page !== 'Practice' && page !== 'Verbal' && page !== 'Math' && (
          <button className="quiet" onClick={() => go('Practice')}>
            <ArrowLeft />
            Back to practice
          </button>
        )}
      </main>
    </>
  )
}
