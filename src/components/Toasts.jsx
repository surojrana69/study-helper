import { useEffect, useState } from 'react'
import { useGame } from '../lib/game'
import BadgeIcon from './BadgeIcon'
import { StarIcon } from './Icons'

const COLORS = ['#f6d84a', '#2141a8', '#e4572e', '#24764a', '#93abff', '#ffffff']

export default function Toasts() {
  const { toasts, burst } = useGame()
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-3 lg:bottom-6 lg:items-end lg:pr-6" aria-live="polite">
        {toasts.map((t) => (
          t.kind === 'xp' ? (
            <div key={t.id} className="toast-in flex items-center gap-2.5 rounded-full bg-ink py-1.5 pl-1.5 pr-4 text-sm text-paper shadow-lg">
              <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-extrabold tabular-nums text-[#1b2330]">+{t.xp} XP</span>
              <span>{t.text}</span>
            </div>
          ) : (
            <div key={t.id} className="toast-in flex items-center gap-3 rounded-xl border border-rule bg-sheet py-2.5 pl-2.5 pr-5 shadow-[0_12px_30px_-10px_rgb(15_23_42/.35)]">
              {t.kind === 'badge'
                ? <BadgeIcon icon={t.icon} earned size={44} />
                : <span className="grid size-11 place-items-center rounded-full bg-pen text-sheet"><StarIcon /></span>}
              <span>
                <span className="block text-xs text-muted">{t.sub}</span>
                <span className="block font-extrabold">{t.text}</span>
              </span>
            </div>
          )
        ))}
      </div>
      <Confetti trigger={burst} />
    </>
  )
}

/** A short paper-confetti burst for level-ups and badges. Skipped with reduced motion. */
function Confetti({ trigger }) {
  const [pieces, setPieces] = useState([])
  useEffect(() => {
    if (!trigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = trigger
    setPieces(Array.from({ length: 36 }, (_, i) => ({
      key: `${id}-${i}`, left: 30 + Math.random() * 40, dx: (Math.random() - 0.5) * 60,
      delay: Math.random() * 0.15, rot: Math.random() * 720 - 360, color: COLORS[i % COLORS.length],
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
    })))
    const t = setTimeout(() => setPieces([]), 1800)
    return () => clearTimeout(t)
  }, [trigger])
  if (!pieces.length) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span key={p.key} className="confetti" style={{
          left: `${p.left}vw`, width: p.w, height: p.h, background: p.color, animationDelay: `${p.delay}s`,
          '--dx': `${p.dx}vw`, '--rot': `${p.rot}deg`,
        }} />
      ))}
    </div>
  )
}
