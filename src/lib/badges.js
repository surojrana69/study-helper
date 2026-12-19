/*
  Badges come from two places:
  1. GENERAL_BADGES below — work for any subject.
  2. "badges" in content/<subject>/subject.json — course-specific, built from rules:
       notes: [6]                      finish these units' notes
       syllabusUnits: [7]              tick every topic in these units
       syllabusPercent: 50             tick this % of the whole syllabus
       quizCorrect: { units, count }   right quiz answers in these units
       practised: 30                   old questions marked practised
       allNotes: true                  finish every unit's notes
  Every rule in a badge must be met. Progress is the average of the parts.

  Exam badges read g.exam, which GameProvider fills from the signed exam ledger
  (examReceipt.js → verifyLedger). Hand-edited attempts fail verification and do not count.
*/
const frac = (value, target) => Math.max(0, Math.min(1, target ? value / target : 0))

export const GENERAL_BADGES = [
  { id: 'first-step', title: 'First Step', icon: 'spark', description: 'Earn your first XP.', test: (g) => frac(g.xp, 1) },
  { id: 'streak-3', title: 'On a Roll', icon: 'flame', description: 'Study three days in a row.', test: (g) => frac(g.bestStreak, 3) },
  { id: 'streak-7', title: '7-Day Streak', icon: 'flame', description: 'Study seven days in a row.', test: (g) => frac(g.bestStreak, 7) },
  { id: 'quiz-25', title: 'Quiz Regular', icon: 'target', description: 'Answer 25 quiz questions correctly.', test: (g) => frac(g.counters['quiz-correct'] || 0, 25) },
  { id: 'quick-draw', title: 'Quick Draw', icon: 'bolt', description: 'Score 2,000 in one Rapid Fire round.', test: (g) => frac(g.bestOf('rapid'), 2000) },
  { id: 'sharp-matcher', title: 'Sharp Matcher', icon: 'puzzle', description: 'Clear Term Matcher in 40 seconds or less.', test: (g) => (g.lowestOf('matcher') <= 40 ? 1 : g.counters['matcher-played'] ? 0.5 : 0) },
  { id: 'flash-50', title: 'Card Memory', icon: 'cards', description: 'Mark 50 flashcards as "Got it".', test: (g) => frac(g.counters['flash-got'] || 0, 50) },
  { id: 'deep-focus', title: 'Deep Focus', icon: 'timer', description: 'Complete four focus sessions.', test: (g) => frac(g.counters.pomodoros || 0, 4) },
  { id: 'level-5', title: 'Level 5', icon: 'star', description: 'Reach level 5.', test: (g) => frac(g.xp, 1000) },
  { id: 'exam-ready', title: 'Exam Ready', icon: 'exam', description: 'Pass a full mock or past paper in Exam mode.', test: (g) => frac(g.exam?.verifiedPasses || 0, 1) },
  { id: 'clean-sheet', title: 'Clean Sheet', icon: 'shield', description: 'Pass a full paper in Exam mode with zero integrity strikes.', test: (g) => frac(g.exam?.cleanPasses || 0, 1) },
  { id: 'distinction', title: 'Distinction', icon: 'trophy', description: 'Score 80% or more in a TU Standard Mock.', test: (g) => frac(g.exam?.bestMockPercent || 0, 80) },
]

export function subjectBadgeProgress(rule, { subject, game, checked, practised }) {
  const sid = subject.id
  const parts = []
  const finished = (u) => !!game.once[`${sid}:notes:${u}`]
  const unitTopics = (u) => subject.syllabus.units.find((x) => x.unit === u)?.topics || []

  if (rule.notes) parts.push(rule.notes.filter(finished).length / rule.notes.length)
  if (rule.syllabusUnits) {
    parts.push(rule.syllabusUnits.reduce((s, u) => {
      const t = unitTopics(u)
      return s + (t.length ? t.filter((x) => checked[x.id]).length / t.length : 0)
    }, 0) / rule.syllabusUnits.length)
  }
  if (rule.syllabusPercent) {
    const all = subject.syllabus.units.flatMap((u) => u.topics)
    const pct = all.length ? (all.filter((t) => checked[t.id]).length / all.length) * 100 : 0
    parts.push(frac(pct, rule.syllabusPercent))
  }
  if (rule.quizCorrect) {
    const n = rule.quizCorrect.units.reduce((s, u) => s + (game.counters[`quiz-correct:${sid}:${u}`] || 0), 0)
    parts.push(frac(n, rule.quizCorrect.count))
  }
  if (rule.practised) parts.push(frac(Object.values(practised).filter(Boolean).length, rule.practised))
  if (rule.allNotes) parts.push(subject.units.length ? subject.units.filter((u) => finished(u.unit)).length / subject.units.length : 0)

  const progress = parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 0
  return progress
}
