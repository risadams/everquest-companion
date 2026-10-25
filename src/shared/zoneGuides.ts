// Zone quest guides: hand-curated walkthroughs for zones whose quests are a chain of steps rather
// than a list of turn-in items (Plane of Sky has its own tab for that shape).
//
// Source: eqlwiki.com pages Nektropos_Castle, Hate,_Betrayal,_and_Trust, The_Tragic_Tale_of_House_Everling
// and The_Betrayer, read 2026-10-25. The wiki marks the castle-entry walkthrough as temporary, so a
// step is a claim about the game as the wiki describes it, not something this app verified.
//
// The rest of ZONE_GUIDES is generated from the wiki's quest Walkthrough sections by
// scripts/gen-zone-guides.mts (zoneGuides.generated.json); a hand-written guide for a zone wins over it.
//
// Every string here is player-facing copy: normal dashes, never U+2014 or U+2013.

import generated from './zoneGuides.generated.json'

export interface GuideStep {
  /** Stable within its guide; keys the persisted checkbox. Never renumber a shipped id. */
  id: string
  text: string
  /** A `/waypoint` target or a plain place, shown beside the step. */
  where?: string
  /** Exact phrases to say, in order. */
  say?: string[]
}

export interface GuideSection {
  id: string
  title: string
  /** One line under the title: quest giver, level, classes, rewards. */
  note?: string
  steps: GuideStep[]
}

export interface ZoneGuide {
  id: string
  /** The zone's short name: the map stem the Maps tab opens. */
  short: string
  title: string
  levels: string
  /** One line: what the player gets out of the whole guide. */
  summary: string
  sections: GuideSection[]
}

const HAND_GUIDES: readonly ZoneGuide[] = [
  {
    id: 'nektropos',
    short: 'nektropos',
    title: 'Nektropos Castle',
    levels: 'Levels 45-60, Undead and Golem',
    summary: 'Get in, build the keys, then finish House Everling. Opens every door and every rare in the castle.',
    sections: [
      {
        id: 'entry',
        title: 'Castle entry (Hate, Betrayal, and Trust)',
        steps: [
          {
            id: 'entry-ozval',
            text: 'Hail Retainer Ozval at the huts in the middle of Lake Nerius (west of Nektulos Forest).',
            where: 'Lake Nerius',
            say: ['Hail, Retainer Ozval', 'dark times', 'Peril']
          },
          {
            id: 'entry-ring',
            text: 'Loot the Ancient Signet Ring of House Everling from the Corrupted Kedgespawn (level 55). It is underwater at the top left of the map. You may need /pick or a private instance.',
            where: '/waypoint 2662,1229,-115'
          },
          { id: 'entry-ring-turnin', text: 'Hand the ring to Ozval.' },
          {
            id: 'entry-tyslin',
            text: 'Get the Peerless Sapphire from Merchant Tyslin in North Felwithe. Check it is in your bags before you leave.',
            where: 'North Felwithe',
            say: ['Hail, Merchant Tyslin', 'Ozval sent me']
          },
          {
            id: 'entry-coil',
            text: "Get the Exquisite Gem Setter from Merchant Rylin Coil in Ak'Anon. Check it is in your bags before you leave.",
            where: "Ak'Anon",
            say: ['Hail, Rylin Coil', 'Ozval sent me']
          },
          { id: 'entry-items-turnin', text: 'Hand the Sapphire and the Gem Setter to Ozval.' },
          {
            id: 'entry-priestess',
            text: 'Find the High Priestess of Ulkorruuk on the second floor of an empty U-shaped building on the west side of the Plane of Hate. Do not be hidden or sneaking, and do not be in an instance.',
            where: '/waypoint -90,287,127',
            say: ['Hail, High Priestess of Ulkorruuk', 'swear']
          },
          { id: 'entry-blessing-turnin', text: 'Hand the Blessing of the Betrayer to Ozval.' },
          { id: 'entry-gates', text: 'Follow the road north from Ozval and click the gates.', where: 'Lake Nerius' }
        ]
      },
      {
        id: 'library-key',
        title: 'Nektropos Library Key',
        steps: [
          {
            id: 'lib-black',
            text: 'Pick up the glowing Harpsichord Black Key near the Game Master.',
            where: 'Southwest'
          },
          {
            id: 'lib-white',
            text: 'Pick up the glowing Harpsichord White Key in the storage area full of boxes.',
            where: 'Northwest'
          },
          {
            id: 'lib-string',
            text: 'Pick up the glowing Harpsichord String in the Tormentor room.',
            where: 'Southeast'
          },
          {
            id: 'lib-plectrum',
            text: "Pick up the glowing Harpsichord Plectrum in the Priestess of Ulkorruuk's room.",
            where: 'Southeast'
          },
          {
            id: 'lib-combine',
            text: 'Combine all four in the piano in the main hall near Lord Ollix to make the Nektropos Library Key.',
            where: 'Main hall'
          }
        ]
      },
      {
        id: 'doors',
        title: 'Quest progression and door keys (The Betrayer)',
        steps: [
          {
            id: 'door-sileniu',
            text: 'Find Lady Sileniu Everling on the second floor and swear to kill Plimptos.',
            where: 'Second floor, northeast',
            say: ['Hail, Lady Sileniu Everling', 'He', 'swear']
          },
          {
            id: 'door-plimptos',
            text: 'Go back downstairs to Plimptos and take the sword hilt.',
            say: ['Hail, Plimptos', 'crimes', 'brought back']
          },
          {
            id: 'door-handmaiden',
            text: "Hail Alexa's Handmaiden to start the next part.",
            where: 'Second floor, southeast'
          },
          {
            id: 'door-sisters',
            text: 'Kill the spirits of the six sisters around the edges of the second floor: Jenni, Melanie, Crysta, Sheila, Elise and Deirdre Everling. Each kill costs 2 Host of Nektropos faction.',
            where: 'Second floor, edges'
          },
          {
            id: 'door-greatroom',
            text: "Hail Alexa's Handmaiden again for the Nektropos Great Room Key.",
            say: ["Hail, Alexa`s Handmaiden"]
          },
          {
            id: 'door-alexa',
            text: 'Kill Alexa Everling for the Private Chamber Key. The hilt becomes a small blade.',
            where: 'Second floor, southwest, just off the main hall'
          },
          {
            id: 'door-basement',
            text: "In the Guard Captain's room, use the secret entrance behind the bookshelf to reach the basement. Follow the corridor southwest and kill the Juggernaut for the Basement Key.",
            where: 'Second floor, northwest, west side'
          }
        ]
      },
      {
        id: 'lord',
        title: 'Lord Rikantus Everling',
        steps: [
          {
            id: 'lord-enter',
            text: 'Enter the room beside the Juggernaut and fight the lord.',
            where: 'Basement'
          },
          {
            id: 'lord-golems',
            text: 'Every 20% of his health he spawns a golem that cuts the damage he takes. Kill the golem, ignore the zombies, then go back to the lord.'
          },
          { id: 'lord-burst', text: 'Below 5% a horde of zombies and the golem spawn. Burst him down.' }
        ]
      },
      {
        id: 'finish',
        title: 'Finishing the quest (The Tragic Tale of House Everling)',
        steps: [
          {
            id: 'fin-end',
            text: 'Tell Plimptos it is over. He disappears and you receive Blood\'s Unity.',
            say: ['end']
          },
          {
            id: 'fin-confess',
            text: 'Go upstairs to Lady Everling.',
            where: 'Second floor, northeast',
            say: ['dead', 'confess']
          },
          { id: 'fin-kill', text: 'Kill Lady Sileniu Everling.' },
          {
            id: 'fin-ollix',
            text: 'Return to Lord Ollix in the main hall to finish the quest.',
            where: 'Main hall',
            say: ['tragic']
          }
        ]
      }
    ]
  }
]

/** Hand-written guides first, then one generated guide per other zone. */
export const ZONE_GUIDES: readonly ZoneGuide[] = [
  ...HAND_GUIDES,
  ...generated.guides.filter((g) => !HAND_GUIDES.some((h) => h.id === g.id))
]

/** The persisted-tick key of one step: guide id and step id. */
export const guideStepKey = (guide: ZoneGuide, step: GuideStep): string => `${guide.id}/${step.id}`

/** Every step key of a guide, in reading order. */
export function guideStepKeys(guide: ZoneGuide): string[] {
  return guide.sections.flatMap((sec) => sec.steps.map((s) => guideStepKey(guide, s)))
}

/** How many of `keys` are ticked. */
export function countDone(keys: readonly string[], done: ReadonlySet<string>): number {
  return keys.filter((k) => done.has(k)).length
}
