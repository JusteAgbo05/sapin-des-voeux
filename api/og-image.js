import { createElement as h } from 'react'
import { ImageResponse } from '@vercel/og'
import { getPublicTreeShareData } from '../server/sharePreviewData.js'

const THEME_PALETTES = {
  heritage: {
    label: 'TRADITION',
    dark: '#0d4936',
    mid: '#176b4b',
    light: '#3f9a6c',
    accent: '#e9bd68',
    ornaments: ['#b9434b', '#e9bd68', '#f4ead7', '#2e8c63'],
    glow: '#f5c86a',
  },
  frost: {
    label: 'HIVER',
    dark: '#16415c',
    mid: '#347da0',
    light: '#91c5dc',
    accent: '#dbeaf2',
    ornaments: ['#78b4d7', '#e8f2f7', '#b9cde0', '#5e94b7'],
    glow: '#cbeaff',
  },
  forest: {
    label: 'FORÊT',
    dark: '#103f32',
    mid: '#1a694b',
    light: '#4d9a70',
    accent: '#e2c47f',
    ornaments: ['#d9bd79', '#f1e5c7', '#397c5b', '#b94e4c'],
    glow: '#e7c77e',
  },
}

const TOPPER_LABELS = { star: 'Étoile', snowflake: 'Flocon', angel: 'Ange' }
const SILHOUETTE_LABELS = { classic: 'Classique', slim: 'Élancé', lush: 'Généreux' }
const GARLAND_COLORS = { champagne: '#e9bd68', warm: '#fff0c8', multicolor: '#f3d26f' }

function normalizeSettings(value) {
  const settings = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  return {
    theme: THEME_PALETTES[settings.theme] ? settings.theme : 'heritage',
    silhouette: SILHOUETTE_LABELS[settings.silhouette] ? settings.silhouette : 'classic',
    topper: TOPPER_LABELS[settings.topper] ? settings.topper : 'star',
    garland: GARLAND_COLORS[settings.garland] ? settings.garland : 'champagne',
    lit: settings.lit !== false,
  }
}

function treeIllustration(settings, palette) {
  const widthFactor = settings.silhouette === 'slim' ? 0.82 : settings.silhouette === 'lush' ? 1.12 : 1
  const x = (value) => 210 + (value - 210) * widthFactor
  const garland = GARLAND_COLORS[settings.garland]
  const ornaments = [
    [x(162), 205, 11, palette.ornaments[0]],
    [x(244), 226, 10, palette.ornaments[1]],
    [x(126), 290, 12, palette.ornaments[2]],
    [x(282), 306, 12, palette.ornaments[0]],
    [x(178), 335, 10, palette.ornaments[1]],
    [x(238), 365, 12, palette.ornaments[2]],
    [x(92), 378, 11, palette.ornaments[3]],
    [x(323), 390, 11, palette.ornaments[1]],
  ]

  const starPoints = '210,34 219,55 243,57 225,73 231,97 210,84 189,97 195,73 177,57 201,55'
  const topper = settings.topper === 'star'
    ? h('polygon', { points: starPoints, fill: '#ffe8a6', stroke: '#fff7da', strokeWidth: 3 })
    : settings.topper === 'snowflake'
      ? h('g', { stroke: '#eaf6ff', strokeWidth: 7, strokeLinecap: 'round' },
          h('path', { d: 'M210 38 V94 M184 53 L236 79 M236 53 L184 79' }),
          h('circle', { cx: 210, cy: 66, r: 5, fill: '#ffffff', stroke: 'none' }),
        )
      : h('g', null,
          h('circle', { cx: 210, cy: 56, r: 11, fill: '#ffe8c8' }),
          h('path', { d: 'M194 72 Q177 54 174 75 Q184 87 198 83 M226 72 Q243 54 246 75 Q236 87 222 83', fill: '#f4ead7', stroke: '#e8d4a4', strokeWidth: 3 }),
          h('path', { d: 'M210 69 L191 105 H229 Z', fill: '#f5e8c9', stroke: '#d9bb79', strokeWidth: 2 }),
        )

  return h('svg', {
    width: 430,
    height: 500,
    viewBox: '0 0 420 500',
    xmlns: 'http://www.w3.org/2000/svg',
  },
    h('defs', null,
      h('linearGradient', { id: 'treeFill', x1: '0', y1: '0', x2: '1', y2: '1' },
        h('stop', { offset: '0%', stopColor: palette.light }),
        h('stop', { offset: '52%', stopColor: palette.mid }),
        h('stop', { offset: '100%', stopColor: palette.dark }),
      ),
      h('radialGradient', { id: 'treeHalo' },
        h('stop', { offset: '0%', stopColor: palette.glow, stopOpacity: '0.34' }),
        h('stop', { offset: '100%', stopColor: palette.glow, stopOpacity: '0' }),
      ),
    ),
    h('circle', { cx: 210, cy: 240, r: 205, fill: 'url(#treeHalo)' }),
    h('ellipse', { cx: 210, cy: 459, rx: 154 * widthFactor, ry: 18, fill: '#dce9ef', opacity: 0.22 }),
    h('path', { d: `M${x(194)} 380 H${x(226)} V447 H${x(194)} Z`, fill: '#76513a' }),
    h('path', { d: `M210 98 L${x(158)} 218 L${x(262)} 218 Z`, fill: 'url(#treeFill)' }),
    h('path', { d: `M210 142 L${x(112)} 330 L${x(308)} 330 Z`, fill: 'url(#treeFill)' }),
    h('path', { d: `M210 202 L${x(58)} 425 L${x(362)} 425 Z`, fill: 'url(#treeFill)' }),
    h('path', { d: `M210 98 L${x(158)} 218 L${x(190)} 202 Z`, fill: palette.dark, opacity: 0.45 }),
    h('path', { d: `M210 142 L${x(112)} 330 L${x(181)} 302 Z`, fill: palette.dark, opacity: 0.34 }),
    h('path', { d: `M210 202 L${x(58)} 425 L${x(187)} 386 Z`, fill: palette.dark, opacity: 0.3 }),
    h('path', { d: `M${x(154)} 206 Q210 255 ${x(266)} 206`, fill: 'none', stroke: garland, strokeWidth: 5, strokeLinecap: 'round' }),
    h('path', { d: `M${x(119)} 305 Q210 358 ${x(301)} 305`, fill: 'none', stroke: garland, strokeWidth: 5, strokeLinecap: 'round' }),
    h('path', { d: `M${x(78)} 382 Q210 440 ${x(342)} 382`, fill: 'none', stroke: garland, strokeWidth: 5, strokeLinecap: 'round' }),
    ...ornaments.map(([cx, cy, r, fill]) => h('g', { key: `${cx}-${cy}` },
      h('circle', { cx, cy, r: r + 3, fill: settings.lit ? palette.glow : '#000000', opacity: settings.lit ? 0.25 : 0.12 }),
      h('circle', { cx, cy, r, fill, stroke: '#fff1d4', strokeWidth: 2 }),
      h('circle', { cx: cx - r * 0.28, cy: cy - r * 0.34, r: Math.max(2, r * 0.2), fill: '#ffffff', opacity: 0.7 }),
    )),
    h('g', { opacity: settings.lit ? 1 : 0.52 },
      ...[ [175, 205], [238, 222], [130, 303], [280, 318], [194, 350], [236, 386], [88, 392], [334, 405] ].map(([cx, cy], index) => h('circle', {
        key: `bulb-${index}`,
        cx: x(cx), cy, r: 5,
        fill: settings.lit ? (index % 2 ? '#fff4cd' : '#f7d77f') : '#b7c1b9',
      })),
    ),
    topper,
    h('g', { stroke: '#e7c77e', strokeWidth: 2 },
      h('rect', { x: x(64), y: 428, width: 58, height: 48, rx: 4, fill: '#a74750' }),
      h('rect', { x: x(89), y: 428, width: 9, height: 48, fill: '#f1d38a', stroke: 'none' }),
      h('rect', { x: x(56), y: 421, width: 74, height: 10, rx: 3, fill: '#c75c62' }),
      h('rect', { x: x(294), y: 435, width: 60, height: 42, rx: 4, fill: '#1d7052' }),
      h('rect', { x: x(319), y: 435, width: 9, height: 42, fill: '#f1d38a', stroke: 'none' }),
      h('rect', { x: x(286), y: 428, width: 76, height: 10, rx: 3, fill: '#3a916b' }),
    ),
  )
}

function cardElement(tree, wishCount) {
  const settings = normalizeSettings(tree.settings)
  const palette = THEME_PALETTES[settings.theme]
  const maxWishes = Number(tree.max_wishes) || 16
  const name = String(tree.name || 'Mon sapin des vœux').slice(0, 60)
  const countLabel = `${wishCount} / ${maxWishes} vœux accrochés`
  const titleSize = name.length > 30 ? 48 : name.length > 20 ? 56 : 66

  return h('div', {
    style: {
      width: '1200px', height: '630px', display: 'flex', position: 'relative', overflow: 'hidden',
      background: 'linear-gradient(118deg, #07172b 0%, #0b2234 52%, #123b36 100%)',
      color: '#f6eddc', fontFamily: 'Arial, sans-serif',
    },
  },
    h('div', { style: { position: 'absolute', left: '770px', top: '-150px', width: '560px', height: '560px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(233,189,104,0.20) 0%, rgba(233,189,104,0) 70%)' } }),
    h('div', { style: { position: 'absolute', left: '60px', top: '42px', width: '8px', height: '8px', borderRadius: '50%', background: '#f5d98e' } }),
    h('div', { style: { position: 'absolute', left: '680px', top: '86px', width: '5px', height: '5px', borderRadius: '50%', background: '#ffffff', opacity: 0.8 } }),
    h('div', { style: { position: 'absolute', left: '1100px', top: '72px', width: '7px', height: '7px', borderRadius: '50%', background: '#f5d98e' } }),
    h('div', { style: { position: 'absolute', left: '720px', bottom: '78px', width: '4px', height: '4px', borderRadius: '50%', background: '#ffffff', opacity: 0.65 } }),
    h('div', {
      style: { width: '60%', padding: '54px 20px 52px 72px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative' },
    },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px' } },
        h('div', { style: { width: '42px', height: '42px', borderRadius: '50%', border: '1px solid rgba(233,189,104,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f0ca7a', fontSize: '24px' } }, '✦'),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '3px' } },
          h('span', { style: { color: '#e9bd68', fontSize: '16px', letterSpacing: '3px', fontWeight: 700 } }, 'LE SAPIN DES VŒUX'),
          h('span', { style: { color: 'rgba(246,237,220,.62)', fontSize: '12px', letterSpacing: '2px' } }, 'CHRISTMAS DEV CHALLENGE · 2026'),
        ),
      ),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '18px', marginTop: '14px' } },
        h('div', { style: { color: palette.accent, fontSize: '15px', letterSpacing: '3px', fontWeight: 700 } }, palette.label),
        h('div', { style: { fontSize: `${titleSize}px`, fontWeight: 700, lineHeight: 1.06, color: '#fff3dc', maxWidth: '650px' } }, name),
        h('div', { style: { color: 'rgba(246,237,220,.82)', fontSize: '25px', lineHeight: 1.35, maxWidth: '570px' } }, 'Un vœu. Une lumière. Une magie à partager.'),
      ),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '18px', marginTop: '16px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', border: '1px solid rgba(233,189,104,.55)', borderRadius: '999px', padding: '13px 20px', background: 'rgba(255,255,255,.06)' } },
          h('span', { style: { color: palette.accent, fontSize: '20px' } }, '✦'),
          h('span', { style: { fontSize: '18px', fontWeight: 700, color: '#fff2d7' } }, countLabel),
        ),
        h('span', { style: { color: 'rgba(246,237,220,.58)', fontSize: '14px' } }, `${SILHOUETTE_LABELS[settings.silhouette]} · ${TOPPER_LABELS[settings.topper]}`),
      ),
    ),
    h('div', { style: { width: '40%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', paddingRight: '28px' } },
      treeIllustration(settings, palette),
    ),
    h('div', { style: { position: 'absolute', left: '72px', right: '72px', bottom: '24px', height: '1px', background: 'rgba(233,189,104,.32)' } }),
    h('div', { style: { position: 'absolute', right: '72px', bottom: '38px', color: 'rgba(246,237,220,.56)', fontSize: '13px', letterSpacing: '2px' } }, 'SAPIN PERSONNEL · BÉNIN'),
  )
}

export async function GET(request) {
  const url = new URL(request.url)
  const slug = url.searchParams.get('slug')

  if (!slug) {
    return new Response('Paramètre slug manquant.', { status: 400 })
  }

  try {
    const shareData = await getPublicTreeShareData(slug)
    if (!shareData) return new Response('Sapin introuvable ou privé.', { status: 404 })

    return new ImageResponse(cardElement(shareData.tree, shareData.wishCount), {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400',
        'Content-Disposition': 'inline; filename="sapin-des-voeux.png"',
      },
    })
  } catch (error) {
    console.error('[og-image] Failed to generate image:', error)
    return new Response('Impossible de générer l’aperçu du sapin.', { status: 500 })
  }
}
