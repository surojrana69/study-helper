import { useGame } from '../lib/game'
import { BookIcon, CloseIcon, ExamIcon, FlameIcon, GamepadIcon, HomeIcon, ListIcon, PaperIcon, PenIcon, TargetIcon } from './Icons'

export const NAV = [
  { page: 'home', label: 'Home', icon: HomeIcon },
  { page: 'notes', label: 'Notes', icon: BookIcon },
  { page: 'syllabus', label: 'Syllabus', icon: ListIcon },
  { page: 'questions', label: 'Old questions', icon: PaperIcon },
  { page: 'models', label: 'Model questions', icon: PenIcon },
  { page: 'quiz', label: 'Quiz', icon: TargetIcon },
  { page: 'exam', label: 'Exam mode', icon: ExamIcon },
  { page: 'arcade', label: 'Study Arcade', icon: GamepadIcon },
]

export default function Sidebar({ subject, subjects, onSubject, page, progress, open, onClose }) {
  const { level, streak, state } = useGame()
  const counts = {
    notes: subject.notes.length,
    syllabus: `${progress.done}/${progress.total}`,
    questions: subject.oldQuestions.questions.length,
    models: subject.modelSets.length || 0,
    quiz: subject.quiz.length,
  }

  return (
    <>
      <div onClick={onClose} aria-hidden="true"
        className={`fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px] transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-rule bg-desk transition-transform duration-300 lg:z-30 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Main navigation">
        <div className="px-5 pb-4 pt-6">
          <div className="flex items-start justify-between gap-2">
            <a href="#/home" onClick={onClose} className="block">
              <p className="text-sm text-muted">{subject.code || 'Study Helper'}</p>
              <p className="mt-0.5 text-xl font-extrabold leading-tight tracking-tight">{subject.title}</p>
            </a>
            <button onClick={onClose} className="-mr-2 rounded p-1.5 text-muted hover:text-ink lg:hidden" aria-label="Close menu"><CloseIcon /></button>
          </div>
          {subjects.length > 1 && (
            <label className="mt-3 block text-sm">
              <span className="sr-only">Subject</span>
              <select value={subject.id} onChange={(e) => onSubject(e.target.value)} className="w-full rounded-md border border-rule bg-sheet px-2 py-1.5 text-sm">
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </label>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3">
          <ul className="space-y-0.5">
            {NAV.map(({ page: p, label, icon: Icon }) => {
              const active = page === p
              return (
                <li key={p}>
                  <a href={`#/${p}`} onClick={onClose} aria-current={active ? 'page' : undefined}
                    className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors ${active ? 'bg-sheet font-bold text-ink shadow-[0_1px_2px_rgb(15_23_42/.06)]' : 'text-muted hover:bg-sheet/60 hover:text-ink'}`}>
                    <Icon width={18} height={18} className={active ? 'text-pen' : 'text-faint group-hover:text-muted'} />
                    <span className="flex-1">{label}</span>
                    {!!counts[p] && <span className="text-xs tabular-nums text-faint">{counts[p]}</span>}
                    {p === 'exam' && <span className="rounded-full border border-pen/40 px-1.5 text-[11px] font-bold text-pen">TU</span>}
                    {p === 'arcade' && <span className="rounded-full bg-gold px-1.5 text-[11px] font-bold text-[#1b2330]">3</span>}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        <a href="#/home" onClick={onClose} className="m-3 block rounded-xl bg-sheet p-4 hover:shadow-[0_1px_3px_rgb(15_23_42/.1)]">
          <div className="flex items-baseline justify-between">
            <p className="font-extrabold">Level {level.level} <span className="font-normal text-muted">{level.title}</span></p>
            <p className={`flex items-center gap-1 text-sm font-bold ${streak.count ? 'text-flame' : 'text-faint'}`} title={`${streak.count}-day streak`}>
              <FlameIcon width={15} height={15} /> {streak.count}
            </p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-desk">
            <div className="h-full rounded-full bg-gold transition-[width] duration-700" style={{ width: `${level.progress * 100}%` }} />
          </div>
          <p className="mt-1.5 text-xs tabular-nums text-muted">{state.xp} XP, {level.next - state.xp} to level {level.level + 1}</p>
        </a>
      </aside>
    </>
  )
}
