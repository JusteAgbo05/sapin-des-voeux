import { escapeHtml, getPublicTreeShareData } from '../server/sharePreviewData.js'

function htmlResponse(markup, status = 200, cacheSeconds = 300) {
  return new Response(markup, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': `public, max-age=0, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

function renderNotFound(origin) {
  const fallbackImage = `${origin}/images/og-sapin-des-voeux.jpg`
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Sapin introuvable — Le sapin des vœux</title>
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Le sapin des vœux">
  <meta property="og:title" content="Un sapin vous attend — Le sapin des vœux">
  <meta property="og:description" content="Découvrez les sapins de Noël et partagez vos souhaits avec vos proches.">
  <meta property="og:image" content="${escapeHtml(fallbackImage)}">
</head>
<body><p>Ce sapin est introuvable ou n'est plus public. <a href="${escapeHtml(origin)}">Découvrir Le sapin des vœux</a>.</p></body>
</html>`
}

export async function GET(request) {
  const requestUrl = new URL(request.url)
  const origin = requestUrl.origin
  const slug = requestUrl.searchParams.get('slug')

  if (!slug) return htmlResponse(renderNotFound(origin), 404, 60)

  try {
    const shareData = await getPublicTreeShareData(slug)
    if (!shareData) return htmlResponse(renderNotFound(origin), 404, 60)

    const { tree, wishCount } = shareData
    const safeName = escapeHtml(tree.name || 'Mon sapin des vœux')
    const canonicalUrl = `${origin}/sapin/${encodeURIComponent(tree.slug)}`
    const imageUrl = `${origin}/api/og-image?slug=${encodeURIComponent(tree.slug)}`
    const themeLabels = {
      heritage: 'traditionnel',
      frost: 'hivernal',
      forest: 'nature',
    }
    const theme = themeLabels[tree.settings?.theme] || 'féérique'
    const description = `Découvrez « ${tree.name || 'Mon sapin des vœux'} », un sapin ${theme} décoré avec ses proches. ${wishCount} vœu${wishCount > 1 ? 'x' : ''} déjà accroché${wishCount > 1 ? 's' : ''} ! Ajoutez le vôtre.`
    const safeDescription = escapeHtml(description)
    const safeCanonicalUrl = escapeHtml(canonicalUrl)
    const safeImageUrl = escapeHtml(imageUrl)
    const redirectTarget = JSON.stringify(canonicalUrl).replace(/</g, '\\u003c')

    const markup = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#08162b">
  <title>${safeName} — Le sapin des vœux</title>
  <meta name="description" content="${safeDescription}">
  <link rel="canonical" href="${safeCanonicalUrl}">
  <meta property="og:site_name" content="Le sapin des vœux">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${safeName} — Le sapin des vœux">
  <meta property="og:description" content="${safeDescription}">
  <meta property="og:url" content="${safeCanonicalUrl}">
  <meta property="og:image" content="${safeImageUrl}">
  <meta property="og:image:secure_url" content="${safeImageUrl}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Aperçu personnalisé du sapin ${safeName} sur Le sapin des vœux">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${safeName} — Le sapin des vœux">
  <meta name="twitter:description" content="${safeDescription}">
  <meta name="twitter:image" content="${safeImageUrl}">
  <meta name="twitter:image:alt" content="Aperçu personnalisé du sapin ${safeName}">
</head>
<body>
  <main><h1>${safeName}</h1><p>${safeDescription}</p><p><a href="${safeCanonicalUrl}">Ouvrir ce sapin</a></p></main>
  <script>window.location.replace(${redirectTarget});</script>
</body>
</html>`

    return htmlResponse(markup, 200, 300)
  } catch (error) {
    console.error('[share-preview] Failed to render metadata:', error)
    return htmlResponse(
      '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Le sapin des vœux</title></head><body><p>Aperçu temporairement indisponible.</p></body></html>',
      503,
      30,
    )
  }
}
