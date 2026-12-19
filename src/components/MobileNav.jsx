import { BookIcon, ExamIcon, GamepadIcon, HomeIcon, MoreIcon, TargetIcon } from './Icons'

const TABS = [
  { page: 'home', label: 'Home', icon: HomeIcon },
  { page: 'notes', label: 'Notes', icon: BookIcon },
  { page: 'quiz', label: 'Quiz', icon: TargetIcon },
  { page: 'exam', label: 'Exam', icon: ExamIcon },
  { page: 'arcade', label: 'Arcade', icon: GamepadIcon },
]

/** Bottom tab bar for phones. "More" opens the full sidebar. */
export default function MobileNav({ page, onMore }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Quick navigation">
      <ul className="grid grid-cols-6">
        {TABS.map(({ page: p, label, icon: Icon }) => (
          <li key={p}>
            <a href={`#/${p}`} aria-current={page === p ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${page === p ? 'font-bold text-pen' : 'text-muted'}`}>
              <Icon width={21} height={21} />{label}
            </a>
          </li>
        ))}
        <li>
          <button onClick={onMore} className="flex w-full flex-col items-center gap-0.5 py-2 text-[11px] text-muted">
            <MoreIcon width={21} height={21} />More
          </button>
        </li>
      </ul>
    </nav>
  )
}
