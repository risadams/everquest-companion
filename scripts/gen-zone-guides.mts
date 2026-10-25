/**
 * Zone guide generator: one guide per zone, one section per quest that STARTS there.
 *
 *   npx tsx scripts/gen-zone-guides.mts
 *
 * Only quests the wiki itself says are in Legends survive: a page the wiki marks outOfEra (its own
 * action=eqlmetadata predicate, fetched once into cache/quests/quest-era.json, 450 titles per POST) or
 * whose text says the quest is absent or cannot be completed in Legends is dropped. Most quest pages are
 * imported EverQuest Live content, so this is a filter, not a proof a quest works in Legends.
 *
 * Reads the quest scraper's wikitext cache (scripts/sources/cache/quests) and the committed
 * quests.json, writes src/shared/zoneGuides.generated.json. Nothing is invented. A step is a line the
 * wiki's own Walkthrough spells out for the player: a bold action line ("Hand in three Fire Beetle
 * Eyes.") or a run of `You say, '...'` lines. NPC replies are lore and are dropped.
 */
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { zoneEntryFor } from '../src/shared/zones'
import { stripMarkup } from './sources/questPage'
import { wikiPost } from './sources/wikiApi'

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

const ERA_CACHE = resolve(CACHE, 'quest-era.json')
const NOT_IN_LEGENDS = /does not appear to be in (?:eq|everquest):? ?legends|cannot (?:currently )?be completed (?:in|on) (?:eq|everquest):? ?legends|not (?:currently )?(?:accessible|available|in) (?:in )?(?:eq|everquest):? ?legends/i

async function outOfEraTitles(titles: string[]): Promise<Set<string>> {
  if (existsSync(ERA_CACHE)) return new Set(JSON.parse(readFileSync(ERA_CACHE, 'utf8')) as string[])
  const out: string[] = []
  for (let i = 0; i < titles.length; i += 450) {
    const j = await wikiPost<{ eqlmetadata?: { pages?: { title: string; outOfEra: boolean }[] } }>({
      action: 'eqlmetadata',
      titles: titles.slice(i, i + 450).join('|')
    })
    for (const p of j.eqlmetadata?.pages ?? []) if (p.outOfEra) out.push(p.title.replace(/_/g, ' '))
  }
  writeFileSync(ERA_CACHE, JSON.stringify(out.sort()) + '\n', 'utf8')
  return new Set(out)
}

const quests = (JSON.parse(readFileSync(QUESTS, 'utf8')) as { quests: QuestRow[] }).quests

interface Section {
  id: string
  title: string
  note?: string
  steps: Step[]
}
const outOfEra = await outOfEraTitles(quests.map((q) => q.page))
let droppedEra = 0
let droppedText = 0
const byZone = new Map<string, { title: string; sections: Section[]; levels: number[] }>()
const unresolved = new Map<string, number>()
let noSteps = 0
let kept = 0

for (const q of quests) {
  if (outOfEra.has(q.page)) {
    droppedEra += 1
    continue
  }
  const entry = zoneEntryFor(q.startZone)
  if (entry === null) {
    const k = q.startZone ?? '(no start zone)'
    unresolved.set(k, (unresolved.get(k) ?? 0) + 1)
    continue
  }
  const pageid = pageIdByTitle.get(q.page)
  if (pageid === undefined) continue
  const text = readFileSync(resolve(CACHE, `page-${pageid}.wikitext`), 'utf8')
  if (NOT_IN_LEGENDS.test(text)) {
    droppedText += 1
    continue
  }
  const steps = stepsFor(walkthrough(text), String(pageid))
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
console.log(`dropped: ${droppedEra} outOfEra, ${droppedText} by page text`)
console.log(`${guides.length} zone guides, ${kept} quests kept, ${noSteps} with no walkthrough steps`)
console.log('unresolved start zones:', [...unresolved.entries()].sort((a, b) => b[1] - a[1]).map((e) => e.join(':')).join(' | '))
