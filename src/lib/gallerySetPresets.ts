/**
 * Ready-made set (chapter) names photographers can add to a gallery with one
 * click. Grouped by kind of shoot, not only weddings.
 */
export interface SetPresetGroup {
  key: string
  label: string
  sets: string[]
}

export const SET_PRESET_GROUPS: SetPresetGroup[] = [
  {
    key: 'hochzeit',
    label: 'Hochzeit',
    sets: [
      'Getting Ready', 'First Look', 'Trauung', 'Standesamt', 'Sektempfang',
      'Gruppenfotos', 'Paarshooting', 'Details', 'Dekoration', 'Feier',
      'Eröffnungstanz', 'Party',
    ],
  },
  {
    key: 'familie',
    label: 'Familie & Baby',
    sets: ['Familie', 'Babybauch', 'Newborn', 'Geschwister', 'Kinder'],
  },
  {
    key: 'portrait',
    label: 'Portrait & Business',
    sets: ['Portraits', 'Business', 'Team', 'Headshots'],
  },
  {
    key: 'allgemein',
    label: 'Allgemein',
    sets: ['Highlights', 'Momente', 'Schwarz-Weiß', 'Outdoor', 'Studio'],
  },
]

/** Every preset name, in group order. */
export const SET_PRESETS: string[] = SET_PRESET_GROUPS.flatMap(g => g.sets)
