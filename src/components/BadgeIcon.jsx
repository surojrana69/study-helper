import * as I from './Icons'

const MAP = {
  spark: I.SparkIcon, flame: I.FlameIcon, target: I.TargetIcon, bolt: I.BoltIcon, puzzle: I.PuzzleIcon,
  cards: I.CardsIcon, timer: I.TimerIcon, star: I.StarIcon, plug: I.PlugIcon, server: I.ServerIcon,
  lock: I.LockIcon, send: I.SendIcon, remote: I.RemoteIcon, flag: I.FlagIcon, check: I.TickIcon,
  book: I.BookIcon, paper: I.PaperIcon, trophy: I.TrophyIcon,
  shield: I.ShieldIcon, exam: I.ExamIcon, clock: I.ClockIcon,
}

/** A round enamel-pin style medal. Locked badges show a progress arc instead of colour. */
export default function BadgeIcon({ icon, earned, progress = 0, size = 56 }) {
  const Icon = MAP[icon] || I.StarIcon
  const r = 25, c = 2 * Math.PI * r
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 56 56" className="absolute inset-0" aria-hidden="true">
        {earned ? (
          <>
            <circle cx="28" cy="28" r="26" fill="var(--color-gold)" />
            <circle cx="28" cy="28" r="21.5" fill="none" stroke="var(--color-ink)" strokeOpacity=".18" strokeDasharray="2 3" />
          </>
        ) : (
          <>
            <circle cx="28" cy="28" r="25" fill="var(--color-desk)" stroke="var(--color-rule)" strokeWidth="2" />
            {progress > 0 && (
              <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-pen)" strokeWidth="2.5" strokeLinecap="round"
                strokeDasharray={`${c * progress} ${c}`} transform="rotate(-90 28 28)" />
            )}
          </>
        )}
      </svg>
      <Icon width={size * 0.42} height={size * 0.42} className={`relative ${earned ? 'text-[#1b2330]' : 'text-faint'}`} />
    </span>
  )
}
