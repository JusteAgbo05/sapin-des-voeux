export const DEFAULT_TREE_SETTINGS = Object.freeze({
  lit: true,
  silhouette: 'classic',
  theme: 'heritage',
  topper: 'star',
  garland: 'champagne',
  defaultColor: 2,
})

const VALID_VALUES = {
  silhouette: ['classic', 'slim', 'lush'],
  theme: ['heritage', 'frost', 'forest'],
  topper: ['star', 'snowflake', 'angel'],
  garland: ['champagne', 'warm', 'multicolor'],
}

export function normalizeTreeSettings(value = {}) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const normalized = { ...DEFAULT_TREE_SETTINGS }

  for (const key of Object.keys(VALID_VALUES)) {
    if (VALID_VALUES[key].includes(source[key])) normalized[key] = source[key]
  }

  const color = Number.parseInt(source.defaultColor, 10)
  if (Number.isInteger(color) && color >= 0 && color <= 5) normalized.defaultColor = color
  normalized.lit = source.lit !== false
  return normalized
}

export const TREE_CUSTOMIZATION_OPTIONS = {
  silhouette: [
    { id: 'classic', label: 'Classique', description: 'Équilibré', icon: '♧' },
    { id: 'slim', label: 'Élancé', description: 'Plus fin', icon: '♢' },
    { id: 'lush', label: 'Généreux', description: 'Plus fourni', icon: '✧' },
  ],
  theme: [
    { id: 'heritage', label: 'Tradition', description: 'Rouge & or', colors: ['#b83d45', '#e6b85c', '#1e6849'] },
    { id: 'frost', label: 'Hiver', description: 'Bleu & argent', colors: ['#4b8fc4', '#c9d6e6', '#edf4f6'] },
    { id: 'forest', label: 'Forêt', description: 'Vert & champagne', colors: ['#176548', '#d5b36a', '#e9dec5'] },
  ],
  topper: [
    { id: 'star', label: 'Étoile', symbol: '✦' },
    { id: 'snowflake', label: 'Flocon', symbol: '❄' },
    { id: 'angel', label: 'Ange', symbol: '♧' },
  ],
  garland: [
    { id: 'champagne', label: 'Champagne', description: 'Doré scintillant' },
    { id: 'warm', label: 'Blanc chaud', description: 'Lumière douce' },
    { id: 'multicolor', label: 'Multicolore', description: 'Joyeux et festif' },
  ],
}
