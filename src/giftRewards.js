export const GIFT_REWARDS = [
  {
    id: 'gift-04',
    requiredWishes: 4,
    title: 'L’étoile porte-bonheur',
    subtitle: 'Un premier éclat de magie',
    message: 'Que tes projets trouvent leur chemin et que chaque nouvelle journée apporte une belle occasion de grandir.',
    symbol: '✦',
    accent: '#f5cf79',
  },
  {
    id: 'gift-08',
    requiredWishes: 8,
    title: 'Le flocon de douceur',
    subtitle: 'Une parenthèse de sérénité',
    message: 'Que la paix, la tendresse et les petits bonheurs trouvent toujours une place dans ton foyer.',
    symbol: '❄',
    accent: '#b9dff2',
  },
  {
    id: 'gift-12',
    requiredWishes: 12,
    title: 'La clochette du partage',
    subtitle: 'La magie grandit ensemble',
    message: 'Les plus beaux cadeaux sont les liens que nous cultivons. Merci de faire grandir cette magie avec tes proches.',
    symbol: '♬',
    accent: '#e9bb83',
  },
  {
    id: 'gift-16',
    requiredWishes: 16,
    title: 'La couronne des vœux',
    subtitle: 'Un sapin entièrement illuminé',
    message: 'Ton sapin est complet ! Que tous ces souhaits deviennent autant de petites lumières sur le chemin de la nouvelle année.',
    symbol: '❀',
    accent: '#d9c7ed',
  },
]

export function getGiftProgress(wishCount = 0) {
  return GIFT_REWARDS.map(reward => ({
    ...reward,
    unlocked: wishCount >= reward.requiredWishes,
    remaining: Math.max(0, reward.requiredWishes - wishCount),
  }))
}
