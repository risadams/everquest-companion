// THE GUIDES TAB: step-by-step quest walkthroughs for a zone (src/shared/zoneGuides.ts).
//
// Checked steps live in one renderer pref, `eq.guides.done`, a JSON array of `<guide>/<step>` keys.
// The view unmounts on every tab switch, so the ticks must not live in component state alone.
import { useCallback, useState, type JSX } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  TextField,
  Typography
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  ZONE_GUIDES,
  countDone,
  guideStepKey as stepKey,
  guideStepKeys,
  type GuideSection,
  type GuideStep,
  type ZoneGuide
} from '../../../../shared/zoneGuides'

const DONE_KEY = 'eq.guides.done'
const ZONE_KEY = 'eq.guides.zone'
// A guide with this many sections or fewer opens fully expanded; a zone with dozens of quests does not.
const EXPAND_ALL_MAX = 6

function loadDone(): Set<string> {
  try {
    const raw = localStorage.getItem(DONE_KEY)
    const parsed: unknown = raw === null ? [] : JSON.parse(raw)
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [])
  } catch {
    return new Set()
  }
}

function saveDone(done: ReadonlySet<string>): void {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify([...done]))
  } catch {
    // The ticks just stop surviving a restart.
  }
}

function StepRow({
  step,
  checked,
  onToggle
}: {
  step: GuideStep
  checked: boolean
  onToggle: () => void
}): JSX.Element {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
      <FormControlLabel
        sx={{ alignItems: 'flex-start', m: 0, flex: 1 }}
        control={
          <Checkbox size="small" checked={checked} onChange={onToggle} slotProps={{ input: { 'aria-label': step.text } }} />
        }
        label={
          <Box sx={{ pt: 0.5, opacity: checked ? 0.55 : 1 }}>
            <Typography variant="body2" sx={{ textDecoration: checked ? 'line-through' : 'none' }}>
              {step.text}
            </Typography>
            {step.say !== undefined && (
              <Typography variant="caption" color="text.secondary">
                Say: {step.say.join(' / ')}
              </Typography>
            )}
          </Box>
        }
      />
      {step.where !== undefined && <Chip size="small" variant="outlined" label={step.where} sx={{ mt: 0.5 }} />}
    </Box>
  )
}

function SectionPanel({
  guide,
  section,
  done,
  onToggle
}: {
  guide: ZoneGuide
  section: GuideSection
  done: ReadonlySet<string>
  onToggle: (key: string) => void
}): JSX.Element {
  const finished = countDone(section.steps.map((s) => stepKey(guide, s)), done)
  return (
    <Accordion
      variant="outlined"
      disableGutters
      defaultExpanded={guide.sections.length <= EXPAND_ALL_MAX}
      slotProps={{ transition: { unmountOnExit: true } }}
      data-testid={`guides-section-${section.id}`}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', width: '100%', pr: 1 }}>
          <Box>
            <Typography variant="subtitle2">{section.title}</Typography>
            {section.note !== undefined && (
              <Typography variant="caption" color="text.secondary">
                {section.note}
              </Typography>
            )}
          </Box>
          <Typography variant="caption" color="text.secondary">
            {finished}/{section.steps.length}
          </Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails>
        {section.steps.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            checked={done.has(stepKey(guide, step))}
            onToggle={() => {
              onToggle(stepKey(guide, step))
            }}
          />
        ))}
      </AccordionDetails>
    </Accordion>
  )
}

function GuideHeader({
  guide,
  finished,
  total,
  onReset
}: {
  guide: ZoneGuide
  finished: number
  total: number
  onReset: () => void
}): JSX.Element {
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <Typography variant="h6">{guide.title}</Typography>
        <Chip size="small" label={guide.levels} />
        <Box sx={{ flex: 1 }} />
        <Button size="small" onClick={onReset} disabled={finished === 0} data-testid="guides-reset">
          Reset
        </Button>
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {guide.summary}
      </Typography>
      <LinearProgress variant="determinate" value={total === 0 ? 0 : (finished / total) * 100} />
    </Box>
  )
}

function GuideBody({ guide }: { guide: ZoneGuide }): JSX.Element {
  const [done, setDone] = useState<Set<string>>(loadDone)
  const onToggle = useCallback((key: string) => {
    setDone((prev) => {
      const next = new Set(prev)
      if (!next.delete(key)) next.add(key)
      saveDone(next)
      return next
    })
  }, [])
  const keys = guideStepKeys(guide)
  const finished = countDone(keys, done)
  const onReset = (): void => {
    const next = new Set([...done].filter((k) => !keys.includes(k)))
    saveDone(next)
    setDone(next)
  }
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }} data-testid={`guides-guide-${guide.id}`}>
      <GuideHeader guide={guide} finished={finished} total={keys.length} onReset={onReset} />
      {guide.sections.map((section) => (
        <SectionPanel key={section.id} guide={guide} section={section} done={done} onToggle={onToggle} />
      ))}
    </Box>
  )
}

function loadZone(): string {
  try {
    const id = localStorage.getItem(ZONE_KEY)
    if (id !== null && ZONE_GUIDES.some((g) => g.id === id)) return id
  } catch {
    // Falls back to the first guide.
  }
  return ZONE_GUIDES[0].id
}

export default function GuidesView(): JSX.Element {
  const [zone, setZone] = useState<string>(loadZone)
  const guide = ZONE_GUIDES.find((g) => g.id === zone) ?? ZONE_GUIDES[0]
  const onZone = (id: string): void => {
    setZone(id)
    try {
      localStorage.setItem(ZONE_KEY, id)
    } catch {
      // The pick just stops surviving a restart.
    }
  }
  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }} data-testid="guides-view">
      <TextField
        select
        size="small"
        label="Zone"
        value={guide.id}
        onChange={(e) => {
          onZone(e.target.value)
        }}
        sx={{ maxWidth: 360 }}
        slotProps={{ htmlInput: { 'data-testid': 'guides-zone' } }}
      >
        {ZONE_GUIDES.map((g) => (
          <MenuItem key={g.id} value={g.id}>
            {g.title}
          </MenuItem>
        ))}
      </TextField>
      <GuideBody key={guide.id} guide={guide} />
    </Box>
  )
}
