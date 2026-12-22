function isSvgElement(source) {
  return typeof SVGElement !== 'undefined' && source instanceof SVGElement
}

async function drawSource(source, width, height) {
  if (!isSvgElement(source)) return source

  const copy = source.cloneNode(true)
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', String(width))
  copy.setAttribute('height', String(height))

  const svgText = new XMLSerializer().serializeToString(copy)
  const raster = new Image()
  const loaded = await new Promise(resolve => {
    raster.onload = () => resolve(true)
    raster.onerror = () => resolve(false)
    raster.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`
  })
  return loaded ? raster : null
}

function canvasToBlob(canvas) {
  return new Promise(resolve => {
    if (canvas.toBlob) {
      canvas.toBlob(resolve, 'image/png')
      return
    }

    try {
      const dataUrl = canvas.toDataURL('image/png')
      fetch(dataUrl).then(response => response.blob()).then(resolve).catch(() => resolve(null))
    } catch {
      resolve(null)
    }
  })
}

/** Build a polished share/export image from the WebGL canvas or SVG fallback. */
export async function createWishImage(source, wishCount = 0) {
  if (!source) return null

  const sourceWidth = isSvgElement(source) ? 800 : source.width
  const sourceHeight = isSvgElement(source) ? 1160 : source.height
  if (!sourceWidth || !sourceHeight) return null

  const ratio = sourceWidth / sourceHeight
  const width = Math.min(1800, Math.max(900, sourceWidth))
  const height = Math.round(width / ratio)
  const output = document.createElement('canvas')
  output.width = width
  output.height = height
  const context = output.getContext('2d')
  if (!context) return null

  const drawable = await drawSource(source, width, height)
  if (!drawable) return null

  context.fillStyle = '#11152d'
  context.fillRect(0, 0, width, height)
  context.drawImage(drawable, 0, 0, width, height)

  const shortSide = Math.min(width, height)
  const topShade = context.createLinearGradient(0, 0, 0, height * 0.23)
  topShade.addColorStop(0, 'rgba(8, 11, 27, 0.72)')
  topShade.addColorStop(1, 'rgba(8, 11, 27, 0)')
  context.fillStyle = topShade
  context.fillRect(0, 0, width, height * 0.23)

  const bottomShade = context.createLinearGradient(0, height * 0.82, 0, height)
  bottomShade.addColorStop(0, 'rgba(8, 11, 27, 0)')
  bottomShade.addColorStop(1, 'rgba(8, 11, 27, 0.76)')
  context.fillStyle = bottomShade
  context.fillRect(0, height * 0.82, width, height * 0.18)

  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.shadowColor = 'rgba(5, 8, 20, 0.75)'
  context.shadowBlur = shortSide * 0.018
  context.fillStyle = '#fff3c4'
  context.font = `600 ${Math.max(30, shortSide * 0.055)}px Georgia, serif`
  context.fillText('Le sapin des vœux', width / 2, height * 0.075, width * 0.82)

  context.shadowBlur = 0
  context.fillStyle = 'rgba(255, 243, 196, 0.86)'
  context.font = `600 ${Math.max(15, shortSide * 0.018)}px Arial, sans-serif`
  context.fillText(`${wishCount} vœu${wishCount === 1 ? '' : 'x'} accroché${wishCount === 1 ? '' : 's'}`, width / 2, height * 0.125)

  context.fillStyle = 'rgba(255, 243, 196, 0.82)'
  context.font = `600 ${Math.max(13, shortSide * 0.015)}px Arial, sans-serif`
  context.fillText('Une lumière pour chaque souhait · Christmas Dev Challenge 2026', width / 2, height * 0.965, width * 0.9)

  return output
}

export async function saveImage(source, wishCount = 0) {
  const image = await createWishImage(source, wishCount)
  if (!image) return false

  const blob = await canvasToBlob(image)
  if (!blob) return false

  try {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'mon-sapin-des-voeux.png'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  } catch {
    return false
  }
}
