import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { normalizeTreeSettings } from './treeCustomization.js'

export const SLOTS = [
  [150,465],[260,470],[205,440],[95,478],[315,478],[140,385],[255,390],[200,345],
  [130,330],[270,335],[170,285],[240,280],[200,230],[155,205],[248,208],[200,160],
]
export const COLORS = [
  ['#c9474d','#ffd6b2'], ['#3976c5','#d6edff'], ['#dba342','#fff0bd'],
  ['#23815c','#d6f4d5'], ['#8b5eb5','#ead7ff'], ['#b8c4d1','#f3f7ff'],
]


function makeStar(outerRadius = 0.46, innerRadius = 0.205) {
  const shape = new THREE.Shape()
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? outerRadius : innerRadius
    const angle = (point / 10) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (point === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    curveSegments: 8,
  })
  geometry.center()
  return geometry
}


function getTreeSurfacePosition(y, angle, offset = 0.08) {
  const progress = THREE.MathUtils.clamp((y - 0.75) / 4.62, 0, 1)
  const surfaceRadius = 1.78 * (1 - progress) + 0.08 + offset
  return new THREE.Vector3(
    Math.sin(angle) * surfaceRadius,
    y,
    Math.cos(angle) * surfaceRadius + 0.035,
  )
}

function addDecorativeBauble(tree, x, y, z, color, radius = 0.115) {
  const group = new THREE.Group()
  group.position.set(x, y, z)
  const material = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.38,
    roughness: 0.13,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    emissive: color,
    emissiveIntensity: 0.055,
  })
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 20), material)
  ball.castShadow = true
  ball.receiveShadow = true
  group.add(ball)

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.27, radius * 0.36, radius * 0.22, 10),
    new THREE.MeshStandardMaterial({ color: '#e7c77f', metalness: 0.82, roughness: 0.22 }),
  )
  cap.position.y = radius * 1.02
  group.add(cap)
  const loop = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.2, radius * 0.035, 6, 12),
    new THREE.MeshStandardMaterial({ color: '#f1d79d', metalness: 0.8, roughness: 0.2 }),
  )
  loop.position.y = radius * 1.26
  group.add(loop)

  const highlight = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.16, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#fff8e8', transparent: true, opacity: 0.78 }),
  )
  highlight.position.set(-radius * 0.34, radius * 0.36, radius * 0.78)
  group.add(highlight)
  tree.add(group)
}

function addBow(tree, x, y, z, scale = 1, color = '#a72e39') {
  const bow = new THREE.Group()
  bow.position.set(x, y, z)
  const ribbonMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08 })
  const loopGeometry = new THREE.TorusGeometry(0.105 * scale, 0.032 * scale, 8, 20)
  const left = new THREE.Mesh(loopGeometry, ribbonMaterial)
  left.scale.set(1.05, 0.7, 0.46)
  left.position.x = -0.09 * scale
  left.rotation.z = -0.38
  const right = new THREE.Mesh(loopGeometry, ribbonMaterial)
  right.scale.set(1.05, 0.7, 0.46)
  right.position.x = 0.09 * scale
  right.rotation.z = 0.38
  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(0.047 * scale, 10, 8),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.24), roughness: 0.38 }),
  )
  const tailGeometry = new THREE.ConeGeometry(0.055 * scale, 0.22 * scale, 4)
  const tailLeft = new THREE.Mesh(tailGeometry, ribbonMaterial)
  tailLeft.position.set(-0.075 * scale, -0.14 * scale, 0)
  tailLeft.rotation.z = -0.24
  const tailRight = new THREE.Mesh(tailGeometry, ribbonMaterial)
  tailRight.position.set(0.075 * scale, -0.14 * scale, 0)
  tailRight.rotation.z = 0.24
  bow.add(left, right, knot, tailLeft, tailRight)
  tree.add(bow)
}

function addSnowflake(tree, x, y, z, scale = 1, color = '#f3ead6') {
  const group = new THREE.Group()
  group.position.set(x, y, z)
  group.scale.setScalar(scale)
  const material = new THREE.MeshStandardMaterial({ color, metalness: 0.34, roughness: 0.38, emissive: color, emissiveIntensity: 0.08 })
  const rodGeometry = new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6)
  for (let index = 0; index < 3; index += 1) {
    const rod = new THREE.Mesh(rodGeometry, material)
    rod.rotation.z = (Math.PI / 3) * index
    group.add(rod)
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), material)
  group.add(center)
  tree.add(group)
  return group
}

function addAngelTopper(tree, color = '#f3d58a') {
  const angel = new THREE.Group()
  angel.position.set(0, 5.55, 0.08)
  const gold = new THREE.MeshStandardMaterial({ color, metalness: 0.62, roughness: 0.28, emissive: color, emissiveIntensity: 0.16 })
  const ivory = new THREE.MeshStandardMaterial({ color: '#f5ead5', roughness: 0.42, metalness: 0.08 })
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.48, 8), gold)
  robe.position.y = -0.08
  robe.castShadow = true
  angel.add(robe)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), ivory)
  head.position.y = 0.23
  head.castShadow = true
  angel.add(head)
  const wingGeometry = new THREE.SphereGeometry(0.15, 16, 12)
  const leftWing = new THREE.Mesh(wingGeometry, ivory)
  leftWing.scale.set(1.2, 0.55, 0.34)
  leftWing.position.set(-0.18, 0.04, -0.015)
  leftWing.rotation.z = 0.3
  const rightWing = leftWing.clone()
  rightWing.position.x = 0.18
  rightWing.rotation.z = -0.3
  angel.add(leftWing, rightWing)
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 24), gold)
  halo.position.set(0, 0.38, 0)
  angel.add(halo)
  tree.add(angel)
  return angel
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

function createScene(scene, rawSettings = {}) {
  const settings = normalizeTreeSettings(rawSettings)
  const palette = {
    heritage: {
      baubles: ['#a9343e', '#d6a34b', '#a9343e', '#d7b96f', '#2b78ad'],
      bow: '#a72e39', star: '#ffe6a0', snow: '#f3ead6', core: '#0b4a36',
      branches: ['#155d42', '#1b704b', '#226f4a'],
      needles: ['#0e503a', '#176546', '#1f7951', '#2c8459'],
    },
    frost: {
      baubles: ['#4b8fc4', '#c7d4e4', '#edf4f6', '#6a9fbd', '#d7e4ee'],
      bow: '#6f9eb9', star: '#eaf4ff', snow: '#eaf4ff', core: '#17384d',
      branches: ['#24536d', '#2e6680', '#397a91'],
      needles: ['#285c76', '#397a91', '#5d9bb0', '#8bbac9'],
    },
    forest: {
      baubles: ['#176548', '#d5b36a', '#e9dec5', '#237c5a', '#b68e4f'],
      bow: '#b68e4f', star: '#f4d99b', snow: '#e9eee7', core: '#123f2f',
      branches: ['#104b36', '#15583d', '#1d6847'],
      needles: ['#0d4934', '#145b3e', '#1d704b', '#39865c'],
    },
  }[settings.theme]
  const garlandConfig = {
    champagne: { wire: '#d8ad62', bulbs: ['#ffe6a6', '#ffd19a', '#d8efff'] },
    warm: { wire: '#e8d7b2', bulbs: ['#fff1cf', '#ffe6b6', '#fff8e6'] },
    multicolor: { wire: '#d8ad62', bulbs: ['#ff7778', '#68aef0', '#ffd45d', '#70d0a0', '#cb91df'] },
  }[settings.garland]
  scene.background = null
  scene.fog = new THREE.FogExp2('#101a31', 0.009)

  const tree = new THREE.Group()
  const silhouetteScale = { classic: [1.08, 1.08, 1.08], slim: [0.88, 1.13, 0.88], lush: [1.16, 1.02, 1.16] }[settings.silhouette]
  tree.scale.set(...silhouetteScale)
  scene.add(tree)

  // Tronc légèrement irrégulier, visible entre les branches et les cadeaux.
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.29, 1.35, 14),
    new THREE.MeshStandardMaterial({ color: '#68452f', roughness: 0.94 }),
  )
  trunk.position.y = 0.67
  trunk.castShadow = true
  trunk.receiveShadow = true
  tree.add(trunk)

  // Volume central sombre : il donne de la profondeur aux branches sans produire
  // les quatre étages coniques trop réguliers de l'ancien modèle.
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(1.78, 4.62, 56, 20),
    new THREE.MeshStandardMaterial({ color: palette.core, roughness: 0.96, metalness: 0.015 }),
  )
  core.position.y = 3.06
  core.castShadow = true
  core.receiveShadow = true
  tree.add(core)

  const levels = 10
  const branchesPerLevel = 12
  const clusterSteps = [0.3, 0.52, 0.72, 0.9]
  const needlesPerCluster = 5
  const branchTotal = 3 * (branchesPerLevel + 2) + (levels - 3) * branchesPerLevel
  const needleCount = branchTotal * clusterSteps.length * needlesPerCluster
  const branchColors = palette.branches
  const branchGeometry = new THREE.CylinderGeometry(0.018, 0.062, 1, 7, 1)
  const branchMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 })
  const branches = new THREE.InstancedMesh(branchGeometry, branchMaterial, branchTotal)
  branches.castShadow = true
  branches.receiveShadow = true
  let branchInstanceIndex = 0
  const needleGeometry = new THREE.ConeGeometry(0.052, 0.34, 5, 1)
  const needleMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.87 })
  const needles = new THREE.InstancedMesh(needleGeometry, needleMaterial, needleCount)
  needles.castShadow = true
  needles.receiveShadow = true
  const dummy = new THREE.Object3D()
  const up = new THREE.Vector3(0, 1, 0)
  const needleColors = palette.needles
  let needleIndex = 0

  // Branches disposées en couronnes décalées : leur longueur diminue vers la cime.
  for (let level = 0; level < levels; level += 1) {
    const progress = level / (levels - 1)
    const y = 1.04 + progress * 4.08
    const radius = 1.73 * Math.pow(1 - progress, 0.91) + 0.09
    const branchCount = level < 3 ? branchesPerLevel + 2 : branchesPerLevel

    for (let branchIndex = 0; branchIndex < branchCount; branchIndex += 1) {
      const angle = (branchIndex / branchCount) * Math.PI * 2 + level * 0.235
      const radial = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)).normalize()
      const side = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle)).normalize()
      const branchLength = radius * 0.94
      const startPoint = new THREE.Vector3(radial.x * 0.035, y, radial.z * 0.035)
      const endPoint = new THREE.Vector3(
        radial.x * branchLength,
        y - Math.max(0.045, branchLength * 0.17),
        radial.z * branchLength,
      )
      const branchVector = new THREE.Vector3().subVectors(endPoint, startPoint)
      const branchDirection = branchVector.clone().normalize()
      dummy.position.copy(startPoint).add(endPoint).multiplyScalar(0.5)
      dummy.quaternion.setFromUnitVectors(up, branchDirection)
      dummy.scale.set(1, branchVector.length(), 1)
      dummy.updateMatrix()
      branches.setMatrixAt(branchInstanceIndex, dummy.matrix)
      branches.setColorAt(branchInstanceIndex, new THREE.Color(branchColors[(level + branchIndex) % branchColors.length]))
      branchInstanceIndex += 1

      clusterSteps.forEach((step, clusterIndex) => {
        const clusterPosition = startPoint.clone().addScaledVector(branchVector, step)
        for (let leafIndex = 0; leafIndex < needlesPerCluster; leafIndex += 1) {
          const spread = (leafIndex - 2) * 0.27
          const lift = leafIndex === 0 ? 0.19 : leafIndex === 4 ? -0.22 : 0.035
          const direction = radial.clone()
            .addScaledVector(side, spread)
            .add(new THREE.Vector3(0, lift, 0))
            .addScaledVector(branchDirection, 0.22)
            .normalize()
          dummy.position.copy(clusterPosition).addScaledVector(direction, 0.085)
          dummy.quaternion.setFromUnitVectors(up, direction)
          dummy.rotateY((leafIndex - 2) * 0.18 + clusterIndex * 0.11)
          const lengthScale = 0.82 + ((level + branchIndex + leafIndex) % 4) * 0.1
          dummy.scale.set(0.82, lengthScale, 0.82)
          dummy.updateMatrix()
          needles.setMatrixAt(needleIndex, dummy.matrix)
          const color = new THREE.Color(needleColors[(level + branchIndex + leafIndex) % needleColors.length])
          needles.setColorAt(needleIndex, color)
          needleIndex += 1
        }
      })
    }
  }
  branches.count = branchInstanceIndex
  branches.instanceMatrix.needsUpdate = true
  if (branches.instanceColor) branches.instanceColor.needsUpdate = true
  tree.add(branches)

  needles.count = needleIndex
  needles.instanceMatrix.needsUpdate = true
  if (needles.instanceColor) needles.instanceColor.needsUpdate = true
  tree.add(needles)

  // Quelques touches de neige reposent sur les branches extérieures.
  const snowCount = 76
  const snowGeometry = new THREE.SphereGeometry(1, 10, 7)
  const snowMaterial = new THREE.MeshStandardMaterial({ color: palette.snow, roughness: 0.96 })
  const snow = new THREE.InstancedMesh(snowGeometry, snowMaterial, snowCount)
  let snowIndex = 0
  for (let level = 0; level < levels && snowIndex < snowCount; level += 1) {
    if (level % 2 !== 0) continue
    const progress = level / (levels - 1)
    const y = 1.04 + progress * 4.08
    const radius = 1.73 * Math.pow(1 - progress, 0.91) + 0.09
    for (let branchIndex = 0; branchIndex < branchesPerLevel && snowIndex < snowCount; branchIndex += 2) {
      const angle = (branchIndex / branchesPerLevel) * Math.PI * 2 + level * 0.235
      const r = radius * (0.76 + (branchIndex % 3) * 0.035)
      dummy.position.set(Math.sin(angle) * r, y - radius * 0.095 + 0.055, Math.cos(angle) * r)
      dummy.rotation.set(0, angle, 0)
      const size = 0.055 + (branchIndex % 3) * 0.012
      dummy.scale.set(size * 1.7, size * 0.42, size)
      dummy.updateMatrix()
      snow.setMatrixAt(snowIndex, dummy.matrix)
      snowIndex += 1
    }
  }
  snow.count = snowIndex
  snow.instanceMatrix.needsUpdate = true
  tree.add(snow)

  // Décorations fixes : boules laquées, nœuds et flocons pour enrichir le feuillage.
  const fixedBaubleLayout = [
    [1.58, -1.34, 0.13], [1.88, 1.34, 0.13],
    [2.3, -1.42, 0.115], [2.62, 1.42, 0.125],
    [3.08, -1.36, 0.105], [3.42, 1.36, 0.11],
    [3.88, -1.32, 0.095], [4.36, 1.3, 0.09],
    [2.78, 1.72, 0.1], [4.0, -1.78, 0.095],
  ]
  const fixedBaubles = fixedBaubleLayout.map(([y, angle, radius], index) => [y, angle, palette.baubles[index % palette.baubles.length], radius])
  fixedBaubles.forEach(([y, angle, color, radius]) => {
    const position = getTreeSurfacePosition(y, angle, radius * 0.52)
    addDecorativeBauble(tree, position.x, position.y, position.z, color, radius)
  })
  const bowOne = getTreeSurfacePosition(2.0, -1.08, 0.12)
  const bowTwo = getTreeSurfacePosition(3.16, 1.08, 0.1)
  const bowThree = getTreeSurfacePosition(4.35, -1.1, 0.08)
  addBow(tree, bowOne.x, bowOne.y, bowOne.z, 0.88, palette.bow)
  addBow(tree, bowTwo.x, bowTwo.y, bowTwo.z, 0.78, palette.bow)
  addBow(tree, bowThree.x, bowThree.y, bowThree.z, 0.68, palette.bow)
  const flakeOne = getTreeSurfacePosition(2.82, 0.55, 0.12)
  const flakeTwo = getTreeSurfacePosition(3.78, -0.6, 0.1)
  const flakeThree = getTreeSurfacePosition(4.72, 0.45, 0.08)
  addSnowflake(tree, flakeOne.x, flakeOne.y, flakeOne.z, 0.78, palette.snow)
  addSnowflake(tree, flakeTwo.x, flakeTwo.y, flakeTwo.z, 0.66, palette.snow)
  addSnowflake(tree, flakeThree.x, flakeThree.y, flakeThree.z, 0.55, palette.snow)

  // Guirlande en spirale, avec un fil plus fin et des ampoules plus nombreuses.
  const garlandPoints = []
  for (let step = 0; step <= 360; step += 1) {
    const progress = step / 360
    const angle = progress * Math.PI * 10.5
    const radius = 1.67 * Math.pow(1 - progress, 0.94) + 0.09
    garlandPoints.push(new THREE.Vector3(
      Math.sin(angle) * radius,
      0.98 + progress * 4.2,
      Math.cos(angle) * radius,
    ))
  }
  const garland = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPoints), 420, 0.014, 8, false),
    new THREE.MeshStandardMaterial({ color: garlandConfig.wire, metalness: 0.78, roughness: 0.24, emissive: garlandConfig.wire, emissiveIntensity: 0.23 }),
  )
  tree.add(garland)

  const bulbCount = 120
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.038, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#fff1bd', emissive: '#ffd16c', emissiveIntensity: 0.2, roughness: 0.2 }),
    bulbCount,
  )
  const bulb = new THREE.Object3D()
  const bulbBaseColors = []
  for (let index = 0; index < bulbCount; index += 1) {
    const progress = (index + 0.5) / bulbCount
    const angle = progress * Math.PI * 10.5
    const radius = 1.69 * Math.pow(1 - progress, 0.94) + 0.1
    bulb.position.set(Math.sin(angle) * radius, 0.98 + progress * 4.2, Math.cos(angle) * radius)
    bulb.scale.setScalar(index % 10 === 0 ? 1.42 : 1)
    bulb.updateMatrix()
    bulbs.setMatrixAt(index, bulb.matrix)
    const baseColor = new THREE.Color(garlandConfig.bulbs[index % garlandConfig.bulbs.length])
    bulbBaseColors.push(baseColor)
    bulbs.setColorAt(index, baseColor)
  }
  bulbs.instanceMatrix.needsUpdate = true
  if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true
  tree.add(bulbs)

  // Étoile facettée et épaisse, avec un cœur lumineux en relief.
  const star = new THREE.Mesh(
    makeStar(),
    new THREE.MeshPhysicalMaterial({ color: palette.star, emissive: palette.star, emissiveIntensity: 0.72, metalness: 0.55, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }),
  )
  star.position.set(0, 5.55, 0.04)
  star.scale.setScalar(1.08)
  star.visible = settings.topper === 'star'
  star.castShadow = true
  const starCore = new THREE.Mesh(
    makeStar(0.22, 0.095),
    new THREE.MeshPhysicalMaterial({ color: '#fff7e4', emissive: palette.star, emissiveIntensity: 0.8, metalness: 0.22, roughness: 0.12, clearcoat: 1 }),
  )
  starCore.position.z = 0.105
  starCore.scale.setScalar(0.9)
  star.add(starCore)
  tree.add(star)
  const snowflakeTopper = addSnowflake(tree, 0, 5.58, 0.12, 1.2, palette.star)
  snowflakeTopper.visible = settings.topper === 'snowflake'
  const angelTopper = addAngelTopper(tree, palette.star)
  angelTopper.visible = settings.topper === 'angel'

  const starLight = new THREE.PointLight(palette.star, 1.05, 5.2, 1.65)
  starLight.position.set(0, 5.48, 0.52)
  tree.add(starLight)
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture(), color: palette.star, transparent: true,
    opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
  }))
  starGlow.position.set(0, 5.55, -0.02)
  starGlow.scale.set(2.05, 2.05, 1)
  tree.add(starGlow)

  const lighting = { enabled: false }
  const ornaments = new THREE.Group()
  tree.add(ornaments)

  // Petit socle de neige sous les cadeaux : pas de grand plan sombre rectangulaire.
  const snowMound = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 28),
    new THREE.MeshPhysicalMaterial({ color: '#e7edf0', roughness: 0.92, metalness: 0.015, clearcoat: 0.12 }),
  )
  snowMound.scale.set(3.05, 0.22, 2.22)
  snowMound.position.set(0, -0.015, -0.18)
  snowMound.receiveShadow = true
  scene.add(snowMound)

  const baseRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.86, 0.022, 8, 112),
    new THREE.MeshStandardMaterial({ color: '#c6a064', metalness: 0.72, roughness: 0.28, emissive: '#795526', emissiveIntensity: 0.16 }),
  )
  baseRim.rotation.x = Math.PI / 2
  baseRim.scale.y = 0.73
  baseRim.position.set(0, 0.06, -0.18)
  scene.add(baseRim)

  const baseGlow = new THREE.PointLight('#e5ba72', 0.52, 7.5, 2)
  baseGlow.position.set(0, 0.72, 1.35)
  scene.add(baseGlow)

  addPresent(scene, [-1.12, 0.42, 1.82], '#a73e4d', -0.18)
  addPresent(scene, [0.95, 0.42, 1.78], '#c89645', 0.16)
  addPresent(scene, [1.34, 0.38, 1.08], '#286b59', 0.32)
  addPresent(scene, [-0.23, 0.33, 2.12], '#e5d9c3', -0.04)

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

  scene.add(new THREE.HemisphereLight('#d9e7ff', '#1a241d', 1.7))
  const moonlight = new THREE.DirectionalLight('#d8e8ff', 2.65)
  moonlight.position.set(-4, 8, 5)
  moonlight.castShadow = true
  moonlight.shadow.mapSize.set(1536, 1536)
  scene.add(moonlight)

  const warmLight = new THREE.PointLight('#ffd28a', 1.0, 10, 2)
  warmLight.position.set(-2.8, 3.2, 3.8)
  scene.add(warmLight)
  const fillLight = new THREE.PointLight('#87a8ff', 1.05, 13)
  fillLight.position.set(4, 4, 4)
  scene.add(fillLight)

  return { tree, core, bulbs, bulbBaseColors, star, starLight, starGlow, starField, lighting, ornaments, flakeGeometry, snowflakeTopper, angelTopper }
}

export default function Tree({ lit, wishes, picked, onPick, canvasRef, settings = {} }) {
  const normalizedSettings = normalizeTreeSettings(settings)
  // Seuls les réglages qui changent réellement la géométrie ou les matériaux recréent la scène.
  // La couleur du prochain vœu et l'éclairage sont appliqués sans reconstruire WebGL.
  const settingsKey = JSON.stringify({ silhouette: normalizedSettings.silhouette, theme: normalizedSettings.theme, topper: normalizedSettings.topper, garland: normalizedSettings.garland })
  const fallbackScale = normalizedSettings.silhouette === 'slim' ? 0.88 : normalizedSettings.silhouette === 'lush' ? 1.12 : 1
  const fallbackPalette = {
    heritage: { light: '#58b77a', mid: '#16764d', dark: '#0c422f', topper: '#f0b938', bulbs: ['#ffd978', '#b9e7ff'] },
    frost: { light: '#9ac6de', mid: '#3c789e', dark: '#183b58', topper: '#e7f2ff', bulbs: ['#d7eaff', '#ffffff'] },
    forest: { light: '#65aa84', mid: '#1b664b', dark: '#103d31', topper: '#e7c77f', bulbs: ['#e8c77c', '#c2e7d2'] },
  }[normalizedSettings.theme]
  const hostRef = useRef(null)
  const sceneRef = useRef(null)
  const onPickRef = useRef(onPick)
  const fallbackGroupRef = useRef(null)
  const fallbackDragRef = useRef({ pointerId: null, lastX: 0, lastY: 0, moved: false, yaw: 0, wishId: null })
  const renderedWishIdsRef = useRef(new Set())
  const ornamentsInitializedRef = useRef(false)
  const [webglUnavailable, setWebglUnavailable] = useState(false)

  useEffect(() => {
    onPickRef.current = onPick
  }, [onPick])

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
      alpha: true,
    })
    if (!context) {
      setWebglUnavailable(true)
      return undefined
    }

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    } catch {
      setWebglUnavailable(true)
      return undefined
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setClearColor(0x000000, 0)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12

    const { tree, core, bulbs, bulbBaseColors, star, starLight, starGlow, starField, lighting, ornaments, flakeGeometry } = createScene(scene, normalizedSettings)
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
      const targetY = 2.8
      camera.aspect = width / height
      const horizontalTarget = narrow ? 5.8 : 7.3
      const horizontalFit = horizontalTarget / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect)
      const distance = Math.max(narrow ? 14.5 : 16.5, horizontalFit)
      // Réduit la charge GPU sur les téléphones sans dégrader l'affichage sur desktop.
      const pixelRatioCap = narrow ? 1.35 : width < 980 ? 1.5 : 1.75
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap))
      camera.position.set(0, targetY + 0.72, distance)
      camera.lookAt(0, targetY, 0)
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      renderer.setClearAlpha(0)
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
    sceneRef.current = { scene, camera, renderer, tree, core, bulbs, star, starLight, starGlow, starField, lighting, ornaments, clock }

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
  }, [canvasRef, settingsKey])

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
    const scale = Math.max(0.38, Math.abs(Math.cos(drag.yaw))) * fallbackScale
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
    // Seul le volume central du feuillage reçoit cette correction d'ambiance ;
    // les cônes décoratifs (notamment la robe de l'ange) gardent leur matériau.
    current.core.material.emissive?.set(lit ? '#062312' : '#000000')
    current.core.material.emissiveIntensity = lit ? 0.22 : 0
    current.renderer.render(current.scene, current.camera)
  }, [lit, settingsKey])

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
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 28, 24),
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
  }, [wishes, settingsKey])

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
                <stop offset="0" stopColor={fallbackPalette.light} />
                <stop offset="0.52" stopColor={fallbackPalette.mid} />
                <stop offset="1" stopColor={fallbackPalette.dark} />
              </linearGradient>
              <radialGradient id="fallback-star">
                <stop stopColor="#fff9e9" />
                <stop offset="1" stopColor={fallbackPalette.topper} />
              </radialGradient>
              <filter id="fallback-glow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <g ref={fallbackGroupRef} transform={`translate(200 0) scale(${fallbackScale} 1) translate(-200 0)`}>
              <ellipse cx="200" cy="538" rx="152" ry="16" fill="#d9e7ef" opacity="0.55" />
              <path d="M200 185 363 506Q200 548 37 506Z" fill="url(#fallback-bough)" />
              <path d="M200 112 319 365Q200 404 81 365Z" fill="url(#fallback-bough)" />
              <path d="M200 54 278 230Q200 263 122 230Z" fill="url(#fallback-bough)" />
              <path d="M181 490h38v55h-38z" fill="#68452f" />
              {normalizedSettings.topper === 'star' && (
                <path d="M200 12 211 43 244 44 219 64 228 96 200 77 172 96 181 64 156 44 189 43Z"
                  fill="url(#fallback-star)" filter={lit ? 'url(#fallback-glow)' : undefined} />
              )}
              {normalizedSettings.topper === 'snowflake' && (
                <g transform="translate(200 56)" stroke={fallbackPalette.topper} strokeWidth="6" strokeLinecap="round" filter={lit ? 'url(#fallback-glow)' : undefined}>
                  <path d="M0 -42V42M-36 -21 36 21M-36 21 36 -21" />
                  <circle r="7" fill={fallbackPalette.topper} stroke="none" />
                </g>
              )}
              {normalizedSettings.topper === 'angel' && (
                <g transform="translate(200 52)" filter={lit ? 'url(#fallback-glow)' : undefined}>
                  <circle cy="-16" r="11" fill="#f5ead5" />
                  <path d="M0 -5 -20 35H20Z" fill={fallbackPalette.topper} />
                  <path d="M-10 -3Q-44 -28 -37 14Q-24 9 -8 10M10 -3Q44 -28 37 14Q24 9 8 10" fill="#f5ead5" stroke={fallbackPalette.topper} strokeWidth="3" />
                  <ellipse cy="-31" rx="14" ry="4" fill="none" stroke={fallbackPalette.topper} strokeWidth="3" />
                </g>
              )}
              <g className="applique-motifs" aria-hidden="true">
                {[
                  [126, 432, '#b44d4e'], [274, 432, '#d8ad58'],
                  [157, 354, '#e7d5af'], [243, 354, '#b44d4e'], [200, 280, '#d8ad58'],
                ].map(([x, y, color], index) => (
                  <g key={index} transform={`translate(${x} ${y})`}>
                    <path d="M0 -12 9 0 0 12 -9 0Z" fill={color} stroke="#f3dda9" strokeWidth="1.2" />
                    <path d="M0 -8 5.5 0 0 8 -5.5 0Z" fill="none" stroke="#f3dda9" strokeWidth="0.8" strokeDasharray="1.5 2" />
                  </g>
                ))}
              </g>
              {Array.from({ length: 30 }, (_, index) => {
              const progress = index / 29
              const angle = progress * Math.PI * 10
              const x = 200 + Math.sin(angle) * (142 * (1 - progress) + 8)
              const y = 494 - progress * 370
              return <circle key={index} cx={x} cy={y} r={index % 5 === 0 ? 4 : 2.6}
                fill={fallbackPalette.bulbs[index % fallbackPalette.bulbs.length]} opacity={lit ? 0.92 : 0.32}
                className={lit ? 'fallback-light' : undefined} />
              })}
              {wishes.map((wish, index) => {
              const slot = Number.isInteger(wish.slot) ? wish.slot : index
              const progress = slot / (SLOTS.length - 1)
              const angle = -1.12 + progress * 2.24
              const radius = 132 * (1 - progress) + 15
              const x = 200 + Math.sin(angle) * radius
              const y = 486 - progress * 342
              return (
                <g key={wish.id} data-wish-id={wish.id} className="fallback-ornament" tabIndex="0" role="button"
                  aria-label={`Lire le vœu : ${wish.text}`}
                  onKeyDown={event => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), onPick(wish))}>
                  <circle className={picked?.id === wish.id ? 'fallback-ball is-selected' : 'fallback-ball'}
                    cx={x} cy={y} r={picked?.id === wish.id ? 19 : 15}
                    fill={COLORS[wish.color % COLORS.length][0]} stroke="#fff1cc" strokeWidth="2" />
                  <circle cx={x - 4} cy={y - 5} r="4" fill="#fff" opacity="0.58" />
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
