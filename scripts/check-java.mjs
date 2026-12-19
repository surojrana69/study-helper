#!/usr/bin/env node
/*
  npm run check:java — compiles every complete Java program in content/ (notes and answers).
  Needs a JDK (javac on PATH). Blocks without a class or interface declaration are treated as
  fragments and skipped. All complete blocks of one Markdown file are compiled together, so a
  remote interface, its server and its client (RMI) can refer to each other.
*/
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content')
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
try { execFileSync('javac', ['-version'], { stdio: 'ignore' }) } catch { console.log('javac not found — install a JDK to check Java examples.'); process.exit(0) }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sh-java-'))
let files = 0, programs = 0, fragments = 0, failed = 0
for (const md of walk(root).filter((f) => f.endsWith('.md'))) {
  const blocks = [...fs.readFileSync(md, 'utf8').matchAll(/```java\n([\s\S]*?)```/g)].map((m) => m[1])
  if (!blocks.length) continue
  files++
  const rounds = [new Map()]
  for (const code of blocks) {
    const name = code.match(/public\s+(?:final\s+|abstract\s+)?(?:class|interface|enum|record)\s+(\w+)/)?.[1]
      || code.match(/^(?:class|interface|enum|record)\s+(\w+)/m)?.[1]
    if (!name || !/^import |^(public )?(class|interface)/m.test(code)) { fragments++; continue }
    let round = rounds.find((r) => !r.has(name))
    if (!round) rounds.push((round = new Map()))
    round.set(name, code)
    programs++
  }
  rounds.forEach((round, i) => {
    if (!round.size) return
    const dir = path.join(tmp, `${path.basename(md, '.md')}-${i}`)
    fs.mkdirSync(dir, { recursive: true })
    const srcs = [...round].map(([n, code]) => { const f = path.join(dir, `${n}.java`); fs.writeFileSync(f, code); return f })
    try {
      execFileSync('javac', ['-nowarn', '-Xlint:none', '-d', dir, ...srcs], { stdio: 'pipe' })
    } catch (e) {
      failed++
      console.log(`\nFAIL ${path.relative(root, md)} [${[...round.keys()].join(', ')}]\n${String(e.stderr).trim()}`)
    }
  })
}
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`\n${files} files, ${programs} complete programs compiled, ${fragments} fragments skipped, ${failed} failed`)
process.exit(failed ? 1 : 0)
