import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

export const SLOTS = [
  [150,465],[260,470],[205,440],[95,478],[315,478],[140,385],[255,390],[200,345],
  [130,330],[270,335],[170,285],[240,280],[200,230],[155,205],[248,208],[200,160],
]
export const COLORS = [
  ['#d75b55','#ffd99b'], ['#3976c5','#d6edff'], ['#dba342','#fff0bd'], ['#39a27b','#d6f4d5'],
]
export const ORNAMENT_STYLES = [
  { value: 'sphere', label: 'Boule' },
  { value: 'star', label: 'Étoile' },
  { value: 'crystal', label: 'Cristal' },
]

const TIERS = [
  { base: 0.72, height: 2.25, radius: 1.72, color: '#14583f' },
  { base: 1.72, height: 2.05, radius: 1.38, color: '#176a49' },
  { base: 2.75, height: 1.82, radius: 1.04, color: '#1c7951' },
  { base: 3.72, height: 1.58, radius: 0.68, color: '#24875a' },
]

function makeStar() {
  const shape = new THREE.Shape()
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? 0.38 : 0.17
    const angle = (point / 10) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (point === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  })
}

function addPresent(scene, position, color, rotation) {
  const present = new THREE.Group()
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.42, 0.42),
    new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.18 }),
  )
  box.castShadow = true
  present.add(box)

  const ribbonMaterial = new THREE.MeshStandardMaterial({ color: '#f3d28a', metalness: 0.65, roughness: 0.28 })
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.44), ribbonMaterial)
  const crossRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.08), ribbonMaterial)
  present.add(ribbon, crossRibbon)

  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(0.51, 0.045, 0.45),
    new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.12 }),
  )
  lid.position.y = 0.215
  lid.castShadow = true
  present.add(lid)

  const bow = new THREE.Group()
  const bowMaterial = new THREE.MeshStandardMaterial({ color: '#f9dfa2', metalness: 0.58, roughness: 0.3 })
  const loopGeometry = new THREE.TorusGeometry(0.075, 0.022, 8, 18)
  const leftLoop = new THREE.Mesh(loopGeometry, bowMaterial)
  leftLoop.scale.set(1, 0.72, 0.55)
  leftLoop.position.set(-0.065, 0.27, 0)
  leftLoop.rotation.z = -0.42
  const rightLoop = new THREE.Mesh(loopGeometry, bowMaterial)
  rightLoop.scale.set(1, 0.72, 0.55)
  rightLoop.position.set(0.065, 0.27, 0)
  rightLoop.rotation.z = 0.42
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), bowMaterial)
  knot.position.y = 0.265
  bow.add(leftLoop, rightLoop, knot)
  present.add(bow)

  present.position.set(...position)
  present.rotation.y = rotation
  present.scale.setScalar(1.25)
  scene.add(present)
}

function makePatchShape(width, height) {
  const shape = new THREE.Shape()
  shape.moveTo(0, height / 2)
  shape.lineTo(width / 2, 0)
  shape.lineTo(0, -height / 2)
  shape.lineTo(-width / 2, 0)
  shape.closePath()
  return shape
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(64, 64, 2, 64, 64, 62)
  gradient.addColorStop(0, 'rgba(255, 239, 190, 0.95)')
  gradient.addColorStop(0.18, 'rgba(255, 210, 116, 0.48)')
  gradient.addColorStop(0.5, 'rgba(255, 190, 92, 0.12)')
  gradient.addColorStop(1, 'rgba(255, 190, 92, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function createScene(scene) {
  scene.background = new THREE.Color('#11152d')
  scene.fog = new THREE.FogExp2('#11152d', 0.024)

  const tree = new THREE.Group()
  tree.scale.setScalar(1.08)
  scene.add(tree)

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.28, 1.25, 12),
    new THREE.MeshStandardMaterial({ color: '#68452f', roughness: 0.92 }),
  )
  trunk.position.y = 0.62
  trunk.castShadow = true
  tree.add(trunk)

  TIERS.forEach(({ base, height, radius, color }) => {
    const tier = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 28, 7),
      new THREE.MeshStandardMaterial({ color, roughness: 0.78, flatShading: true }),
    )
    tier.position.y = base + height / 2
    tier.castShadow = true
    tier.receiveShadow = true
    tree.add(tier)
  })

  const sprigGeometry = new THREE.ConeGeometry(0.13, 0.72, 5)
  const sprigMaterial = new THREE.MeshStandardMaterial({ color: '#2e8057', roughness: 0.86, flatShading: true })
  const sprigs = new THREE.InstancedMesh(sprigGeometry, sprigMaterial, 96)
  const sprig = new THREE.Object3D()
  const up = new THREE.Vector3(0, 1, 0)
  let sprigIndex = 0
  TIERS.forEach(({ base, height, radius }, tierIndex) => {
    for (let branch = 0; branch < 24; branch += 1) {
      const angle = (branch / 24) * Math.PI * 2 + tierIndex * 0.31
      const outward = new THREE.Vector3(Math.sin(angle), -0.58, Math.cos(angle)).normalize()
      sprig.position.set(
        Math.sin(angle) * radius * 0.67,
        base + height * 0.48,
        Math.cos(angle) * radius * 0.67,
      )
      sprig.quaternion.setFromUnitVectors(up, outward)
      sprig.scale.set(1, 0.78 + (branch % 3) * 0.12, 1)
      sprig.updateMatrix()
      sprigs.setMatrixAt(sprigIndex, sprig.matrix)
      sprigIndex += 1
    }
  })
  sprigs.instanceMatrix.needsUpdate = true
  tree.add(sprigs)

  const patchEdges = new THREE.EdgesGeometry(new THREE.ShapeGeometry(makePatchShape(0.32, 0.44)))
  const stitchMaterial = new THREE.LineDashedMaterial({ color: '#f3dda9', dashSize: 0.025, gapSize: 0.024, transparent: true, opacity: 0.82 })
  const patchPositions = [
    [-0.58, 1.58, 1.01, '#b44d4e', -0.12],
    [0.56, 1.66, 0.99, '#d8ad58', 0.12],
    [-0.3, 2.52, 0.77, '#e7d5af', -0.14],
    [0.34, 2.57, 0.74, '#b44d4e', 0.14],
    [0, 3.53, 0.61, '#d8ad58', 0],
  ]
  patchPositions.forEach(([x, y, z, color, rotation]) => {
    const patch = new THREE.Group()
    patch.position.set(x, y, z)
    patch.rotation.z = rotation
    const fabric = new THREE.Mesh(
      new THREE.ShapeGeometry(makePatchShape(0.32, 0.44)),
      new THREE.MeshStandardMaterial({ color, roughness: 0.86, side: THREE.DoubleSide }),
    )
    const stitches = new THREE.LineSegments(patchEdges, stitchMaterial)
    stitches.computeLineDistances()
    stitches.position.z = 0.012
    const embroidery = new THREE.Mesh(
      makeStar(),
      new THREE.MeshStandardMaterial({ color: '#ffe8a1', emissive: '#a66c25', emissiveIntensity: 0.12, side: THREE.DoubleSide }),
    )
    embroidery.scale.setScalar(0.27)
    embroidery.position.z = 0.04
    patch.add(fabric, stitches, embroidery)
    tree.add(patch)
  })

  const garlandPoints = []
  for (let step = 0; step <= 300; step += 1) {
    const progress = step / 300
    const angle = progress * Math.PI * 11
    const radius = 1.62 * (1 - progress) + 0.12
    garlandPoints.push(new THREE.Vector3(
      Math.sin(angle) * radius,
      0.92 + progress * 4.25,
      Math.cos(angle) * radius,
    ))
  }
  const garland = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPoints), 360, 0.018, 7, false),
    new THREE.MeshStandardMaterial({ color: '#d2a65b', metalness: 0.7, roughness: 0.3, emissive: '#a66c25', emissiveIntensity: 0.18 }),
  )
  tree.add(garland)

  const bulbCount = 84
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#fff1bd', emissive: '#ffd16c', emissiveIntensity: 0.2, roughness: 0.22 }),
    bulbCount,
  )
  const bulb = new THREE.Object3D()
  const bulbBaseColors = []
  for (let index = 0; index < bulbCount; index += 1) {
    const progress = (index + 0.5) / bulbCount
    const angle = progress * Math.PI * 11
    const radius = 1.64 * (1 - progress) + 0.14
    bulb.position.set(Math.sin(angle) * radius, 0.92 + progress * 4.25, Math.cos(angle) * radius)
    bulb.scale.setScalar(index % 9 === 0 ? 1.45 : 1)
    bulb.updateMatrix()
    bulbs.setMatrixAt(index, bulb.matrix)
    const baseColor = new THREE.Color(index % 5 === 0 ? '#b9e7ff' : index % 4 === 0 ? '#ff9a6c' : '#ffe49b')
    bulbBaseColors.push(baseColor)
    bulbs.setColorAt(index, baseColor)
  }
  tree.add(bulbs)

  const star = new THREE.Mesh(
    makeStar(),
    new THREE.MeshPhysicalMaterial({ color: '#ffe7a3', emissive: '#f3b83e', emissiveIntensity: 0.6, metalness: 0.42, roughness: 0.22, clearcoat: 0.8 }),
  )
  star.position.set(0, 5.52, 0.06)
  star.scale.setScalar(1.12)
  star.castShadow = true
  tree.add(star)

  const starLight = new THREE.PointLight('#ffd47a', 0.75, 4.5, 1.8)
  starLight.position.set(0, 5.35, 0.5)
  tree.add(starLight)

  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture(),
    color: '#ffe0a0',
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }))
  starGlow.position.set(0, 5.52, -0.02)
  starGlow.scale.set(1.9, 1.9, 1)
  tree.add(starGlow)

  const lighting = { enabled: false }
  const ornaments = new THREE.Group()
  tree.add(ornaments)

  // Le sol reprend exactement la teinte du ciel : aucune ligne d'horizon grise ne coupe la scène.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshBasicMaterial({ color: '#11152d', side: THREE.DoubleSide }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.08
  scene.add(ground)

  const snowMound = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20),
    new THREE.MeshStandardMaterial({ color: '#f1f3ed', roughness: 0.9 }),
  )
  snowMound.scale.set(2.95, 0.23, 2.08)
  snowMound.position.set(0, 0.015, -0.2)
  snowMound.receiveShadow = true
  scene.add(snowMound)

  // Un fin liseré doré souligne le socle enneigé sans détourner l'attention du sapin.
  const baseRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.78, 0.018, 8, 96),
    new THREE.MeshStandardMaterial({ color: '#c49a58', metalness: 0.72, roughness: 0.34, emissive: '#6e4d24', emissiveIntensity: 0.12 }),
  )
  baseRim.rotation.x = Math.PI / 2
  baseRim.scale.y = 0.72
  baseRim.position.set(0, 0.055, -0.2)
  scene.add(baseRim)

  const baseGlow = new THREE.PointLight('#e5ba72', 0.42, 7, 2)
  baseGlow.position.set(0, 0.65, 1.2)
  scene.add(baseGlow)

  addPresent(scene, [-1.05, 0.48, 2.05], '#a73e4d', -0.18)
  addPresent(scene, [0.92, 0.46, 1.95], '#c89645', 0.16)
  addPresent(scene, [1.28, 0.42, 1.25], '#286b59', 0.32)

  const starPositions = new Float32Array(720)
  for (let index = 0; index < 240; index += 1) {
    starPositions[index * 3] = (Math.random() - 0.5) * 42
    starPositions[index * 3 + 1] = Math.random() * 18 - 2
    starPositions[index * 3 + 2] = -Math.random() * 22 - 3
  }
  const starGeometry = new THREE.BufferGeometry()
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
  const starField = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: '#d9e5ff', size: 0.045, transparent: true, opacity: 0.62, sizeAttenuation: true }))
  scene.add(starField)

  const flakePositions = new Float32Array(780)
  for (let index = 0; index < 260; index += 1) {
    flakePositions[index * 3] = (Math.random() - 0.5) * 12
    flakePositions[index * 3 + 1] = Math.random() * 9
    flakePositions[index * 3 + 2] = (Math.random() - 0.5) * 8
  }
  const flakeGeometry = new THREE.BufferGeometry()
  flakeGeometry.setAttribute('position', new THREE.BufferAttribute(flakePositions, 3))
  const flakes = new THREE.Points(flakeGeometry, new THREE.PointsMaterial({ color: '#f1f5ff', size: 0.055, transparent: true, opacity: 0.64, sizeAttenuation: true }))
  scene.add(flakes)

  scene.add(new THREE.HemisphereLight('#d9e7ff', '#1a241d', 2.1))
  const moonlight = new THREE.DirectionalLight('#d8e8ff', 3.1)
  moonlight.position.set(-4, 8, 5)
  moonlight.castShadow = true
  moonlight.shadow.mapSize.set(1024, 1024)
  scene.add(moonlight)

  const fillLight = new THREE.PointLight('#87a8ff', 1.6, 12)
  fillLight.position.set(4, 4, 4)
  scene.add(fillLight)

  return { tree, bulbs, bulbBaseColors, star, starLight, starGlow, starField, lighting, ornaments, flakeGeometry }
}

export default function Tree({ lit, wishes, picked, onPick, onReady, ornamentStyle, canvasRef }) {
  const hostRef = useRef(null)
  const sceneRef = useRef(null)
  const onPickRef = useRef(onPick)
  const onReadyRef = useRef(onReady)
  const fallbackGroupRef = useRef(null)
  const fallbackDragRef = useRef({ pointerId: null, lastX: 0, lastY: 0, moved: false, yaw: 0, wishId: null })
  const renderedWishIdsRef = useRef(new Set())
  const ornamentsInitializedRef = useRef(false)
  const [webglUnavailable, setWebglUnavailable] = useState(false)

  useEffect(() => {
    onPickRef.current = onPick
  }, [onPick])

  useEffect(() => {
    onReadyRef.current = onReady
  }, [onReady])

  useEffect(() => {
    if (webglUnavailable) onReadyRef.current?.()
  }, [webglUnavailable])

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !(canvas instanceof HTMLCanvasElement)) return undefined

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 90)

    const context = canvas.getContext('webgl2', {
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })
    if (!context) {
      setWebglUnavailable(true)
      return undefined
    }

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    } catch {
      setWebglUnavailable(true)
      return undefined
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12

    const { tree, bulbs, bulbBaseColors, star, starLight, starGlow, starField, lighting, ornaments, flakeGeometry } = createScene(scene)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const clock = new THREE.Clock()
    const shimmerColor = new THREE.Color()
    const drag = { pointerId: null, lastX: 0, lastY: 0, moved: false, yaw: 0, pitch: 0 }
    let frame = 0

    const resize = () => {
      const width = Math.max(host.clientWidth, 1)
      const height = Math.max(host.clientHeight, 1)
      const narrow = width < 620
      const short = height < 420
      const targetY = narrow && !short ? 3.45 : short ? 2.5 : 2.8
      camera.aspect = width / height
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const horizontalFit = (narrow ? 6.3 : 7.3) / (2 * tangent * camera.aspect)
      const verticalFit = (narrow && !short ? 8.1 : 7.2) / (2 * tangent)
      const minimumDistance = narrow || short ? 15.5 : 16.5
      const distance = Math.max(minimumDistance, horizontalFit, verticalFit)
      camera.position.set(0, targetY + 0.72, distance)
      camera.lookAt(0, targetY, 0)
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      renderer.render(scene, camera)
    }

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    resizeObserver?.observe(host)

    const intersectWish = event => {
      const bounds = canvas.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(ornaments.children, true)
      return hits.find(hit => {
        let object = hit.object
        while (object && !object.userData.wish) object = object.parent
        return Boolean(object?.userData.wish)
      })
    }
    const pickWish = event => {
      const hit = intersectWish(event)
      if (!hit) return
      let object = hit.object
      while (object && !object.userData.wish) object = object.parent
      if (object?.userData.wish) onPickRef.current(object.userData.wish)
    }
    const startDrag = event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      drag.pointerId = event.pointerId
      drag.lastX = event.clientX
      drag.lastY = event.clientY
      drag.startX = event.clientX
      drag.startY = event.clientY
      drag.moved = false
      canvas.setPointerCapture(event.pointerId)
      canvas.style.cursor = 'grabbing'
    }
    const movePointer = event => {
      if (drag.pointerId === event.pointerId) {
        const deltaX = event.clientX - drag.lastX
        const deltaY = event.clientY - drag.lastY
        drag.moved ||= Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5
        drag.yaw += deltaX * 0.009
        drag.pitch = THREE.MathUtils.clamp(drag.pitch + deltaY * 0.003, -0.24, 0.24)
        drag.lastX = event.clientX
        drag.lastY = event.clientY
        if (reducedMotion) {
          tree.rotation.set(drag.pitch, drag.yaw, 0)
          renderer.render(scene, camera)
        }
        return
      }
      const hit = intersectWish(event)
      canvas.style.cursor = hit ? 'pointer' : 'grab'
    }
    const endDrag = event => {
      if (drag.pointerId !== event.pointerId) return
      const shouldPick = !drag.moved
      drag.pointerId = null
      canvas.style.cursor = 'grab'
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      if (shouldPick) pickWish(event)
    }
    const cancelDrag = event => {
      if (drag.pointerId !== event.pointerId) return
      drag.pointerId = null
      drag.moved = false
      canvas.style.cursor = 'grab'
    }

    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', startDrag)
    canvas.addEventListener('pointermove', movePointer)
    canvas.addEventListener('pointerup', endDrag)
    canvas.addEventListener('pointercancel', cancelDrag)
    if (!resizeObserver) window.addEventListener('resize', resize)
    resize()
    onReadyRef.current?.()
    sceneRef.current = { scene, camera, renderer, tree, bulbs, star, starLight, starGlow, starField, lighting, ornaments, clock }

    if (reducedMotion) {
      renderer.render(scene, camera)
    } else {
      const animate = () => {
        frame = window.requestAnimationFrame(animate)
        const delta = Math.min(clock.getDelta(), 0.05)
        const elapsed = clock.elapsedTime
        const frameScale = delta * 60
        tree.rotation.set(drag.pitch, drag.yaw + Math.sin(elapsed * 0.18) * 0.035, 0)
        star.rotation.z = Math.sin(elapsed * 0.6) * 0.035
        star.rotation.y = Math.sin(elapsed * 0.32) * 0.055
        starField.material.opacity = 0.5 + (0.18 * (0.5 + 0.5 * Math.sin(elapsed * 0.72)))

        // Chaque ampoule scintille avec un léger décalage pour éviter un clignotement uniforme.
        for (let index = 0; index < bulbBaseColors.length; index += 1) {
          const shimmer = 0.78 + (0.22 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + index * 1.73)))
          shimmerColor.copy(bulbBaseColors[index]).multiplyScalar(shimmer)
          bulbs.setColorAt(index, shimmerColor)
        }
        if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true

        const glowPulse = 0.5 + 0.5 * Math.sin(elapsed * 1.45)
        star.material.emissiveIntensity = (lighting.enabled ? 1.05 : 0.28) + glowPulse * (lighting.enabled ? 0.28 : 0.06)
        starLight.intensity = (lighting.enabled ? 1.85 : 0.38) + glowPulse * (lighting.enabled ? 0.7 : 0.12)
        starGlow.material.opacity = (lighting.enabled ? 0.18 : 0.055) + glowPulse * (lighting.enabled ? 0.12 : 0.025)
        starGlow.scale.setScalar(1.36 + glowPulse * 0.12)
        bulbs.material.emissiveIntensity = (lighting.enabled ? 1.45 : 0.1) * (0.82 + glowPulse * 0.18)

        // Les nouvelles boules arrivent avec un léger rebond ; la boule sélectionnée reste mise en valeur.
        for (const ornament of ornaments.children) {
          const birthTime = ornament.userData.birthTime
          let arrivalScale = 1
          if (birthTime !== null && birthTime !== undefined) {
            const progress = THREE.MathUtils.clamp((elapsed - birthTime) / 0.72, 0, 1)
            const eased = 1 - Math.pow(1 - progress, 3)
            arrivalScale = 0.06 + eased * 0.94 + Math.sin(progress * Math.PI) * 0.12 * (1 - progress)
            if (progress >= 1) ornament.userData.birthTime = null
          }
          const selectionPulse = ornament.userData.selected ? 1.1 + Math.sin(elapsed * 3.6) * 0.035 : 1
          ornament.scale.setScalar(arrivalScale * selectionPulse)
          if (ornament.userData.glow) {
            ornament.userData.glow.material.opacity = ornament.userData.selected ? 0.34 + glowPulse * 0.1 : 0.08
          }
        }

        const positions = flakeGeometry.attributes.position.array
        for (let index = 0; index < positions.length; index += 3) {
          positions[index + 1] -= (0.008 + (index % 5) * 0.0004) * frameScale
          positions[index] += Math.sin(elapsed + index) * 0.0007 * frameScale
          if (positions[index + 1] < -0.4) positions[index + 1] = 8.5
        }
        flakeGeometry.attributes.position.needsUpdate = true
        renderer.render(scene, camera)
      }
      animate()
    }

    return () => {
      window.cancelAnimationFrame(frame)
      resizeObserver?.disconnect()
      if (!resizeObserver) window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', startDrag)
      canvas.removeEventListener('pointermove', movePointer)
      canvas.removeEventListener('pointerup', endDrag)
      canvas.removeEventListener('pointercancel', cancelDrag)
      renderer.dispose()
      const textures = new Set()
      scene.traverse(object => {
        object.geometry?.dispose()
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.filter(Boolean).forEach(material => {
          if (material.map) textures.add(material.map)
          material.dispose()
        })
      })
      textures.forEach(texture => texture.dispose())
      sceneRef.current = null
    }
  }, [canvasRef])

  const startFallbackDrag = event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const wish = event.target.closest('[data-wish-id]')
    fallbackDragRef.current = {
      ...fallbackDragRef.current,
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      wishId: wish?.getAttribute('data-wish-id') || null,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveFallback = event => {
    const drag = fallbackDragRef.current
    if (drag.pointerId !== event.pointerId) return
    const deltaX = event.clientX - drag.lastX
    drag.moved ||= Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5
    drag.yaw += deltaX * 0.009
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    const scale = Math.max(0.38, Math.abs(Math.cos(drag.yaw)))
    fallbackGroupRef.current?.setAttribute('transform', `translate(200 0) scale(${scale} 1) translate(-200 0)`)
  }

  const endFallbackDrag = event => {
    const drag = fallbackDragRef.current
    if (drag.pointerId !== event.pointerId) return
    const shouldPick = !drag.moved
    drag.pointerId = null
    if (shouldPick && drag.wishId) {
      const wish = wishes.find(item => String(item.id) === drag.wishId)
      if (wish) onPick(wish)
    }
    drag.wishId = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  useEffect(() => {
    const current = sceneRef.current
    if (!current) return
    current.lighting.enabled = lit
    current.bulbs.material.emissiveIntensity = lit ? 1.75 : 0.12
    current.starLight.intensity = lit ? 2.3 : 0.45
    current.star.material.emissiveIntensity = lit ? 1.35 : 0.3
    current.starGlow.material.opacity = lit ? 0.24 : 0.07
    current.tree.traverse(object => {
      if (object.isMesh && object.geometry.type === 'ConeGeometry') {
        object.material.emissive?.set(lit ? '#062312' : '#000000')
        object.material.emissiveIntensity = lit ? 0.22 : 0
      }
    })
    current.renderer.render(current.scene, current.camera)
  }, [lit])

  useEffect(() => {
    const current = sceneRef.current
    if (!current) return

    const oldTextures = new Set()
    for (const child of [...current.ornaments.children]) {
      child.traverse(object => {
        object.geometry?.dispose()
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.filter(Boolean).forEach(material => {
          if (material.map) oldTextures.add(material.map)
          material.dispose()
        })
      })
    }
    oldTextures.forEach(texture => texture.dispose())
    current.ornaments.clear()

    const nextIds = new Set()
    const ornamentGlowTexture = wishes.length ? makeGlowTexture() : null
    wishes.forEach((wish, index) => {
      const slot = Number.isInteger(wish.slot) ? wish.slot : index
      const progress = slot / (SLOTS.length - 1)
      const y = 1.18 + progress * 3.82
      const radius = 1.48 * (1 - progress) + 0.18
      const angle = -1.12 + progress * 2.24
      const ornament = new THREE.Group()
      ornament.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius + 0.12)
      ornament.userData.selected = picked?.id === wish.id
      const isNewWish = ornamentsInitializedRef.current && !renderedWishIdsRef.current.has(wish.id)
      ornament.userData.birthTime = isNewWish && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? current.clock.getElapsedTime()
        : null

      const color = COLORS[((wish.color % COLORS.length) + COLORS.length) % COLORS.length][0]
      const ornamentGeometry = ornamentStyle === 'star'
        ? makeStar()
        : ornamentStyle === 'crystal'
          ? new THREE.OctahedronGeometry(0.2, 0)
          : new THREE.SphereGeometry(0.16, 28, 24)
      if (ornamentStyle === 'star') ornamentGeometry.scale(0.42, 0.42, 0.42)
      const ball = new THREE.Mesh(
        ornamentGeometry,
        new THREE.MeshPhysicalMaterial({
          color,
          metalness: 0.28,
          roughness: 0.14,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
          emissive: color,
          emissiveIntensity: picked?.id === wish.id ? 0.42 : 0.12,
        }),
      )
      ball.userData.wish = wish
      ball.scale.setScalar(1)
      ornament.userData.ball = ball
      ornament.add(ball)

      // Un reflet doux donne du relief à la boule sans ajouter de géométrie lourde.
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: ornamentGlowTexture,
        color,
        transparent: true,
        opacity: picked?.id === wish.id ? 0.38 : 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }))
      glow.scale.set(0.72, 0.72, 1)
      glow.position.z = -0.015
      ornament.userData.glow = glow
      ornament.add(glow)

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.065, 0.07, 10),
        new THREE.MeshStandardMaterial({ color: '#e6c47e', metalness: 0.75, roughness: 0.24 }),
      )
      cap.position.y = 0.17
      cap.userData.wish = wish
      ornament.add(cap)

      const loop = new THREE.Mesh(
        new THREE.TorusGeometry(0.045, 0.009, 6, 12),
        new THREE.MeshStandardMaterial({ color: '#e6c47e', metalness: 0.8, roughness: 0.25 }),
      )
      loop.position.y = 0.22
      loop.userData.wish = wish
      ornament.add(loop)
      current.ornaments.add(ornament)
      nextIds.add(wish.id)
    })

    renderedWishIdsRef.current = nextIds
    ornamentsInitializedRef.current = true
    current.renderer.render(current.scene, current.camera)
  }, [wishes, ornamentStyle])

  useEffect(() => {
    const current = sceneRef.current
    if (!current) return

    current.ornaments.children.forEach(ornament => {
      const selected = ornament.userData.ball?.userData.wish?.id === picked?.id
      ornament.userData.selected = Boolean(selected)
      if (ornament.userData.ball?.material) {
        ornament.userData.ball.material.emissiveIntensity = selected ? 0.42 : 0.12
      }
      if (ornament.userData.glow) ornament.userData.glow.material.opacity = selected ? 0.4 : 0.08
    })
    current.renderer.render(current.scene, current.camera)
  }, [picked])

  return (
    <div className="tree-stage" ref={hostRef}>
      {webglUnavailable ? (
        <div className="tree-fallback">
          <svg ref={canvasRef} viewBox="0 0 400 580" role="group" aria-label="Sapin de Noël"
            onPointerDown={startFallbackDrag} onPointerMove={moveFallback} onPointerUp={endFallbackDrag}
            onPointerCancel={event => { fallbackDragRef.current.pointerId = null }}>
            <defs>
              <linearGradient id="fallback-bough" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#58b77a" />
                <stop offset="0.52" stopColor="#16764d" />
                <stop offset="1" stopColor="#0c422f" />
              </linearGradient>
              <radialGradient id="fallback-star">
                <stop stopColor="#fff9d9" />
                <stop offset="1" stopColor="#f0b938" />
              </radialGradient>
              <filter id="fallback-glow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <g ref={fallbackGroupRef}>
              <ellipse cx="200" cy="538" rx="152" ry="16" fill="#d9e7ef" opacity="0.55" />
              <path d="M200 185 363 506Q200 548 37 506Z" fill="url(#fallback-bough)" />
              <path d="M200 112 319 365Q200 404 81 365Z" fill="url(#fallback-bough)" />
              <path d="M200 54 278 230Q200 263 122 230Z" fill="url(#fallback-bough)" />
              <path d="M181 490h38v55h-38z" fill="#68452f" />
              <path d="M200 12 211 43 244 44 219 64 228 96 200 77 172 96 181 64 156 44 189 43Z"
                fill="url(#fallback-star)" filter={lit ? 'url(#fallback-glow)' : undefined} />
              <g className="applique-motifs" aria-hidden="true">
                {[
                  [126, 432, '#b44d4e'], [274, 432, '#d8ad58'],
                  [157, 354, '#e7d5af'], [243, 354, '#b44d4e'], [200, 280, '#d8ad58'],
                ].map(([x, y, color], index) => (
                  <g key={index} transform={`translate(${x} ${y})`}>
                    <path d="M0 -14 11 0 0 14 -11 0Z" fill={color} stroke="#f3dda9" strokeWidth="1.2" />
                    <path d="M0 -10 7 0 0 10 -7 0Z" fill="none" stroke="#f3dda9" strokeWidth="0.8" strokeDasharray="1.5 2" />
                    <path d="M0 -5 2 -2 5 0 2 2 0 5 -2 2 -5 0 -2 -2Z" fill="#ffe8a1" />
                  </g>
                ))}
              </g>
              {Array.from({ length: 30 }, (_, index) => {
              const progress = index / 29
              const angle = progress * Math.PI * 10
              const x = 200 + Math.sin(angle) * (142 * (1 - progress) + 8)
              const y = 494 - progress * 370
              return <circle key={index} cx={x} cy={y} r={index % 5 === 0 ? 4 : 2.6}
                fill={index % 3 === 0 ? '#b9e7ff' : '#ffd978'} opacity={lit ? 0.92 : 0.32}
                className={lit ? 'fallback-light' : undefined} />
              })}
              {wishes.map((wish, index) => {
              const slot = Number.isInteger(wish.slot) ? wish.slot : index
              const progress = slot / (SLOTS.length - 1)
              const angle = -1.12 + progress * 2.24
              const radius = 132 * (1 - progress) + 15
              const x = 200 + Math.sin(angle) * radius
              const y = 486 - progress * 342
              const ornamentPath = ornamentStyle === 'star'
                ? `M${x} ${y - 18}L${x + 4} ${y - 5}L${x + 17} ${y}L${x + 4} ${y + 5}L${x} ${y + 18}L${x - 4} ${y + 5}L${x - 17} ${y}L${x - 4} ${y - 5}Z`
                : `M${x} ${y - 17}L${x + 13} ${y}L${x} ${y + 17}L${x - 13} ${y}Z`
              return (
                <g key={wish.id} data-wish-id={wish.id} className="fallback-ornament" tabIndex="0" role="button"
                  aria-label={`Lire le vœu : ${wish.text}`}
                  onKeyDown={event => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), onPick(wish))}>
                  {ornamentStyle === 'sphere' ? (
                    <>
                      <circle className={picked?.id === wish.id ? 'fallback-ball is-selected' : 'fallback-ball'}
                        cx={x} cy={y} r={picked?.id === wish.id ? 19 : 15}
                        fill={COLORS[wish.color % COLORS.length][0]} stroke="#fff1cc" strokeWidth="2" />
                      <circle cx={x - 4} cy={y - 5} r="4" fill="#fff" opacity="0.58" />
                    </>
                  ) : (
                    <path className={picked?.id === wish.id ? 'fallback-ball is-selected' : 'fallback-ball'}
                      d={ornamentPath} fill={COLORS[wish.color % COLORS.length][0]} stroke="#fff1cc" strokeWidth="2" />
                  )}
                </g>
              )
              })}
            </g>
          </svg>
        </div>
      ) : (
        <canvas
          className="tree-canvas"
          ref={canvasRef}
          role="img"
          aria-label="Sapin de Noël en 3D. Sélectionnez une boule pour lire son vœu."
        />
      )}
    </div>
  )
}
