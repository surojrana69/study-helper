// Hand-counted tally marks: groups of four strokes crossed by a fifth.
// Used to show how many past papers a topic has appeared in.
export default function Tally({ count, max = 10, className = '' }) {
  const n = Math.min(count, max)
  const groups = []
  for (let i = 0; i < n; i += 5) groups.push(Math.min(5, n - i))
  return (
    <span className={`inline-flex items-end gap-1.5 text-ink ${className}`} role="img" aria-label={`${count} ${count === 1 ? 'time' : 'times'}`}>
      {groups.map((g, gi) => (
        <svg key={gi} width={g === 5 ? 26 : 6 * g} height="16" viewBox={`0 0 ${g === 5 ? 26 : 6 * g} 16`} aria-hidden="true">
          {Array.from({ length: Math.min(g, 4) }).map((_, i) => (
            <path key={i} d={`M${3 + i * 6} ${2 + ((i + gi) % 2) * 0.6}L${3.4 + i * 6 - ((i % 2) * 0.6)} 14.5`}
              stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          ))}
          {g === 5 && <path d="M0.5 12.5 25 3.5" stroke="var(--color-red)" strokeWidth="1.7" strokeLinecap="round" />}
        </svg>
      ))}
    </span>
  )
}
