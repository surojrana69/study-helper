import { useEffect, useMemo, useState } from 'react'
import { subjects } from './lib/content'
import { buildIndex } from './lib/search'
import { useRoute } from './lib/router'
import { useStored } from './lib/store'
import { GameProvider, useGame } from './lib/game'
import { go } from './lib/router'
import { useActiveExam } from './lib/examSession'
import Sidebar, { NAV } from './components/Sidebar'
import MobileNav from './components/MobileNav'
import SearchDialog from './components/SearchDialog'
import FocusTimer from './components/FocusTimer'
import Toasts from './components/Toasts'
import Ring from './components/Ring'
import { MenuIcon, MoonIcon, SearchIcon, SunIcon } from './components/Icons'
import Home from './pages/Home'
import Notes from './pages/Notes'
import Syllabus from './pages/Syllabus'
import OldQuestions from './pages/OldQuestions'
import ModelQuestions from './pages/ModelQuestions'
import Quiz from './pages/Quiz'
import Arcade from './pages/Arcade'
import Exam from './pages/Exam'

const PAGES = { home: Home, notes: Notes, syllabus: Syllabus, questions: OldQuestions, models: ModelQuestions, quiz: Quiz, arcade: Arcade, exam: Exam }

export default function App() {
  if (!subjects.length) {
    return (
      <main className="mx-auto max-w-xl p-10">
        <h1 className="text-2xl font-extrabold">No subjects found</h1>
        <p className="mt-3 text-muted">Add a folder under <code>content/</code> with a <code>subject.json</code> file, then restart <code>npm run dev</code>.</p>
      </main>
    )
  }
  return (
    <GameProvider subjects={subjects}>
      <Shell />
    </GameProvider>
  )
}

function Shell() {
  const route = useRoute()
  const { level, state, toast } = useGame()
  const activeExam = useActiveExam()
  const examLocked = activeExam?.status === 'running'
  const [subjectId, setSubjectId] = useStored('sh:subject', subjects[0].id)
  const subject = subjects.find((s) => s.id === subjectId) || subjects[0]
  const [checked, setChecked] = useStored(`sh:${subject.id}:syllabus`, {})
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const index = useMemo(() => buildIndex(subject), [subject])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('sh:theme', dark ? 'dark' : 'light') } catch { /* ignore */ }
  }, [dark])

  useEffect(() => {
    if (examLocked) { setSearchOpen(false); setMenuOpen(false); return }
    const onKey = (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setSearchOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [examLocked])

  // Exam lockdown: while an attempt runs, every route stays on #/exam and the attempt's subject is shown.
  useEffect(() => {
    if (!examLocked) return
    if (activeExam.subjectId !== subjectId && subjects.some((s) => s.id === activeExam.subjectId)) setSubjectId(activeExam.subjectId)
    if (route.page !== 'exam' || route.param) {
      if (route.page !== 'exam') toast({ kind: 'level', text: 'Exam in progress', sub: 'Study pages unlock when you submit or abort.' })
      go('#/exam')
    }
  }, [examLocked, activeExam, route.page, route.param, subjectId, setSubjectId, toast])

  const pageId = examLocked ? 'exam' : route.page in PAGES ? route.page : 'home'
  useEffect(() => {
    const label = NAV.find((n) => n.page === pageId)?.label
    document.title = `${label ? `${label} — ` : ''}${subject.title}`
  }, [pageId, subject])

  const topicIds = (subject.syllabus.units || []).flatMap((u) => u.topics.map((t) => t.id))
  const progress = { done: topicIds.filter((id) => checked[id]).length, total: topicIds.length }
  const Page = PAGES[pageId]
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform)

  if (examLocked) {
    // Distraction-free exam shell: no sidebar, search, focus timer or study pages.
    return (
      <div className="min-h-screen">
        <main id="main">
          <Exam key={`${subject.id}-exam`} subject={subject} route={route} />
        </main>
        <Toasts />
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded focus:bg-sheet focus:px-3 focus:py-2">Skip to content</a>
      <Sidebar subject={subject} subjects={subjects} onSubject={setSubjectId} page={pageId}
        progress={progress} open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-rule bg-paper/85 backdrop-blur-md">
          <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-6">
            <button onClick={() => setMenuOpen(true)} className="rounded p-1.5 text-muted hover:text-ink lg:hidden" aria-label="Open menu"><MenuIcon /></button>
            <button onClick={() => setSearchOpen(true)}
              className="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-rule bg-sheet px-3 text-left text-sm text-faint transition-colors hover:border-faint sm:max-w-md">
              <SearchIcon className="shrink-0" width={16} height={16} />
              <span className="flex-1 truncate">Search everything</span>
              <kbd className="hidden rounded border border-rule px-1.5 text-xs md:block">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
            </button>
            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              <FocusTimer />
              <a href="#/home" className="flex h-9 items-center gap-2 rounded-md px-1.5 text-sm hover:bg-desk sm:px-2" title={`${state.xp} XP`}>
                <Ring value={level.progress} size={28} stroke={3.5} color="var(--color-gold)" label={`Level ${level.level}`}>
                  <span className="text-[11px] font-extrabold">{level.level}</span>
                </Ring>
                <span className="hidden font-bold tabular-nums sm:inline">{state.xp} XP</span>
              </a>
              <button onClick={() => setDark((d) => !d)} className="rounded-md p-2 text-muted hover:bg-desk hover:text-ink"
                aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
                {dark ? <SunIcon /> : <MoonIcon />}
              </button>
            </div>
          </div>
        </header>

        <main id="main" className="px-4 pb-28 pt-7 sm:px-6 lg:px-10 lg:pb-24">
          <Page key={`${subject.id}-${pageId}`} subject={subject} route={route} checked={checked} setChecked={setChecked} progress={progress} />
        </main>
      </div>

      <MobileNav page={pageId} onMore={() => setMenuOpen(true)} />
      <SearchDialog index={index} open={searchOpen} onClose={() => setSearchOpen(false)} />
      <Toasts />
    </div>
  )
}
