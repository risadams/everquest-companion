/**
 * Zone guide generator: one guide per zone, one section per quest that STARTS there.
 *
 *   npx tsx scripts/gen-zone-guides.mts
 *
 * Offline: reads the quest scraper's wikitext cache (scripts/sources/cache/quests) and the committed
 * quests.json, writes src/shared/zoneGuides.generated.json. Nothing is invented. A step is a line the
 * wiki's own Walkthrough spells out for the player: a bold action line ("Hand in three Fire Beetle
 * Eyes.") or a run of `You say, '...'` lines. NPC replies are lore and are dropped.
 */
import { readFileSync, writeFileSync } from 'fs'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { zoneEntryFor } from '../src/shared/zones'
import { stripMarkup } from './sources/questPage'

const HERE = dirname(fileURLToPath(import.meta.url))
const CACHE = resolve(HERE, 'sources/cache/quests')
const QUESTS = resolve(HERE, '../src/renderer/src/data/eqlegends/quests.json')
const OUT = resolve(HERE, '../src/shared/zoneGuides.generated.json')

interface QuestRow {
  name: string
  page: string
  startZone?: string
  giver?: string
  minLevel?: number
  classes?: string[]
  relatedZones?: string[]
  rewards?: { name: string }[]
}
interface Step {
  id: string
  text: string
  where?: string
  say?: string[]
}

const MAX_STEPS = 40
const MAX_TEXT = 280

const pages = JSON.parse(readFileSync(resolve(CACHE, 'quest-pages.json'), 'utf8')) as { pageid: number; title: string }[]
const pageIdByTitle = new Map(pages.map((p) => [p.title, p.pageid]))

function walkthrough(wikitext: string): string[] {
  const m = /^==\s*Walkthrough\s*==\s*$/im.exec(wikitext)
  if (m === null) return []
  const rest = wikitext.slice(m.index + m[0].length)
  const end = /^==[^=]/m.exec(rest)
  return (end === null ? rest : rest.slice(0, end.index)).split('\n')
}

const clean = (s: string): string => stripMarkup(s).replace(/\s+([.,;:!?])/g, '$1').slice(0, MAX_TEXT)

function stepsFor(lines: string[], prefix: string): Step[] {
  const steps: Step[] = []
  let says: string[] = []
  let loc: string | undefined
  const push = (text: string, say?: string[]): void => {
    if (text === '' || steps.length >= MAX_STEPS) return
    const step: Step = { id: `${prefix}-s${steps.length + 1}`, text }
    if (loc !== undefined) step.where = loc
    if (say !== undefined && say.length > 0) step.say = say
    loc = undefined
    steps.push(step)
  }
  const flushSays = (): void => {
    if (says.length > 0) push(`Say to the NPC: ${says.join(' / ')}`)
    says = []
  }
  for (const raw of lines) {
    const line = raw.trim()
    const locM = /^''Your location is ([^'.]*(?:\.\d+)?[^']*?)\.?''$/.exec(line)
    if (locM !== null) {
      loc = `/loc ${locM[1].replace(/\.$/, '')}`
      continue
    }
    const sayM = /^You say,?\s*'(.*)'\s*$/.exec(line)
    if (sayM !== null) {
      says.push(clean(sayM[1]))
      continue
    }
    const boldM = /^'''(.+)'''\s*$/.exec(line)
    if (boldM !== null) {
      flushSays()
      push(clean(boldM[1]))
    }
  }
  flushSays()
  return steps
}

const quests = (JSON.parse(readFileSync(QUESTS, 'utf8')) as { quests: QuestRow[] }).quests

interface Section {
  id: string
  title: string
  note?: string
  steps: Step[]
}
const byZone = new Map<string, { title: string; sections: Section[]; levels: number[] }>()
const unresolved = new Map<string, number>()
let noSteps = 0
let kept = 0

for (const q of quests) {
  const entry = zoneEntryFor(q.startZone)
  if (entry === null) {
    const k = q.startZone ?? '(no start zone)'
    unresolved.set(k, (unresolved.get(k) ?? 0) + 1)
    continue
  }
  const pageid = pageIdByTitle.get(q.page)
  if (pageid === undefined) continue
  const steps = stepsFor(walkthrough(readFileSync(resolve(CACHE, `page-${pageid}.wikitext`), 'utf8')), String(pageid))
  if (steps.length === 0) {
    noSteps += 1
    continue
  }
  const bits: string[] = []
  if (q.giver !== undefined) bits.push(`From ${clean(q.giver)}`)
  if (q.minLevel !== undefined) bits.push(`level ${q.minLevel}+`)
  if (q.classes !== undefined && q.classes.length > 0) bits.push(q.classes.join(', '))
  if (q.rewards !== undefined && q.rewards.length > 0) {
    bits.push(`Reward: ${q.rewards.slice(0, 4).map((r) => r.name).join(', ')}${q.rewards.length > 4 ? ', ...' : ''}`)
  }
  const z = byZone.get(entry.short) ?? { title: entry.name, sections: [], levels: [] }
  z.sections.push({ id: String(pageid), title: q.name, note: bits.join(' - '), steps })
  if (q.minLevel !== undefined) z.levels.push(q.minLevel)
  byZone.set(entry.short, z)
  kept += 1
}

const guides = [...byZone.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([short, z]) => ({
    id: short,
    short,
    title: z.title,
    levels: z.levels.length > 0 ? `Quests from level ${Math.min(...z.levels)}` : 'Quests',
    summary: `${z.sections.length} quest${z.sections.length === 1 ? '' : 's'} that start in ${z.title}, as the EQ Legends wiki walks them.`,
    sections: z.sections.sort((a, b) => a.title.localeCompare(b.title))
  }))

writeFileSync(OUT, JSON.stringify({ guides }) + '\n', 'utf8')
console.log(`${guides.length} zone guides, ${kept} quests kept, ${noSteps} with no walkthrough steps`)
console.log('unresolved start zones:', [...unresolved.entries()].sort((a, b) => b[1] - a[1]).map((e) => e.join(':')).join(' | '))
