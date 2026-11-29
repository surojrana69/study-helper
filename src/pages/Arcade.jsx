import { useGame } from '../lib/game'
import { useStored } from '../lib/store'
import { flashDeck } from '../lib/gameData'
import { BoltIcon, CardsIcon, PuzzleIcon } from '../components/Icons'
import Flashcards from '../games/Flashcards'
import Matcher from '../games/Matcher'
import RapidFire from '../games/RapidFire'

const GAMES = { flashcards: Flashcards, matcher: Matcher, rapid: RapidFire }

export default function Arcade(props) {
  const Game = GAMES[props.route.param]
  if (Game) return <Game {...props} />
  return <Hub subject={props.subject} />
}

function Hub({ subject }) {
  const { state } = useGame()
  const sid = subject.id
  const [boxes] = useStored(`sh:${sid}:cards`, {})
  const deck = flashDeck(subject)
  const mastered = deck.filter((c) => (boxes[c.id] || 0) >= 2).length
  const bestRapid = state.best[`rapid:${sid}`]
  const bestMatch = Math.min(Infinity, ...Object.entries(state.best).filter(([k]) => k.startsWith(`matcher:${sid}:`)).map(([, v]) => v))

  const games = [
    {
      id: 'rapid', icon: BoltIcon, title: '60-Second Rapid Fire', tone: 'marker',
      text: 'Answer as many as you can in a minute. Three right in a row raises your multiplier, up to ×4.',
      stat: bestRapid ? `High score ${bestRapid.toLocaleString()}` : 'No score yet',
    },
    {
      id: 'flashcards', icon: CardsIcon, title: 'Flashcard Flip', tone: 'pen',
      text: 'Classes, ports, socket options and quiz facts. Flip, then tell it honestly: got it, or review again.',
      stat: `${mastered} of ${deck.length} cards mastered`,
    },
    {
      id: 'matcher', icon: PuzzleIcon, title: 'Term Matcher', tone: 'green',
      text: 'Pair six terms with what they do. Drag or tap. A wrong pair adds three seconds.',
      stat: isFinite(bestMatch) ? `Best time ${bestMatch.toFixed(1)} s` : 'No time yet',
    },
  ]
  const tone = {
    marker: 'bg-gold text-[#1b2330]',
    pen: 'bg-pen text-sheet dark:text-[#0f1623]',
    green: 'bg-green text-sheet dark:text-[#0f1623]',
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Study Arcade</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted">Short games built from your own quiz, terms and past papers. Every round earns XP and counts towards your streak.</p>

      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {games.map((g, i) => (
          <li key={g.id} className="rise" style={{ animationDelay: `${i * 70}ms` }}>
            <a href={`#/arcade/${g.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-rule bg-sheet transition-[transform,border-color] hover:-translate-y-1 hover:border-faint">
              <div className={`flex h-32 items-center justify-center ${tone[g.tone]}`}>
                <g.icon width={54} height={54} className="transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="text-lg font-extrabold">{g.title}</h2>
                <p className="mt-1.5 flex-1 leading-relaxed text-muted">{g.text}</p>
                <div className="mt-5 flex items-center justify-between">
                  <span className="text-sm tabular-nums text-muted">{g.stat}</span>
                  <span className="rounded-lg bg-ink px-3.5 py-1.5 text-sm font-bold text-paper">Play</span>
                </div>
              </div>
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-sm text-muted">
        Games played: <strong className="text-ink">{state.counters['games-played'] || 0}</strong>.
        Cards marked "Got it": <strong className="text-ink">{state.counters['flash-got'] || 0}</strong>.
        Add your own terms in <code className="rounded bg-desk px-1">content/{sid}/terms.json</code>.
      </p>
    </div>
  )
}

export function GameHeader({ title, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <a href="#/arcade" className="text-sm text-pen hover:underline">Study Arcade</a>
        <h1 className="text-[2rem] font-extrabold leading-tight tracking-tight">{title}</h1>
      </div>
      {children}
    </div>
  )
}

export function UnitSelect({ subject, value, onChange, units }) {
  const list = units || subject.units.map((u) => u.unit)
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      Unit
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 rounded-lg border border-rule bg-sheet px-2 text-ink">
        <option value="all">All units</option>
        {list.map((u) => <option key={u} value={u}>{u}. {subject.units.find((x) => x.unit === u)?.title}</option>)}
      </select>
    </label>
  )
}
