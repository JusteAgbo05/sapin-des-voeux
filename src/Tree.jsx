import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { normalizeTreeSettings } from './treeCustomization.js'
import { GIFT_REWARDS } from './giftRewards.js'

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

function addPresent(scene, position, color, rotation, rewardConfig) {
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

  // Le couvercle pivote autour de son arête arrière pour une ouverture crédible.
  const lidPivot = new THREE.Group()
  lidPivot.position.set(0, 0.215, -0.205)
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(0.51, 0.045, 0.45),
    new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.12 }),
  )
  lid.position.z = 0.205
  lid.castShadow = true
  lidPivot.add(lid)

  const bow = new THREE.Group()
  const bowMaterial = new THREE.MeshStandardMaterial({ color: '#f9dfa2', metalness: 0.58, roughness: 0.3 })
  const loopGeometry = new THREE.TorusGeometry(0.075, 0.022, 8, 18)
  const leftLoop = new THREE.Mesh(loopGeometry, bowMaterial)
  leftLoop.scale.set(1, 0.72, 0.55)
  leftLoop.position.set(-0.065, 0.055, 0.205)
  leftLoop.rotation.z = -0.42
  const rightLoop = new THREE.Mesh(loopGeometry, bowMaterial)
  rightLoop.scale.set(1, 0.72, 0.55)
  rightLoop.position.set(0.065, 0.055, 0.205)
  rightLoop.rotation.z = 0.42
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), bowMaterial)
  knot.position.set(0, 0.05, 0.205)
  bow.add(leftLoop, rightLoop, knot)
  lidPivot.add(bow)
  present.add(lidPivot)

  const rewardObject = new THREE.Group()
  const rewardMaterial = new THREE.MeshPhysicalMaterial({ color: '#ffe5a1', emissive: '#e9ad45', emissiveIntensity: 0.9, metalness: 0.52, roughness: 0.2, clearcoat: 1 })
  const rewardStar = new THREE.Mesh(makeStar(0.16, 0.07), rewardMaterial)
  rewardStar.rotation.x = -0.12
  rewardStar.scale.setScalar(0.78)
  rewardObject.add(rewardStar)
  const rewardGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture(), color: rewardConfig.accent || '#f5cf79', transparent: true,
    opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  }))
  rewardGlow.scale.set(0.72, 0.72, 1)
  rewardGlow.position.y = 0.02
  rewardObject.add(rewardGlow)
  rewardObject.position.set(0, 0.13, 0)
  rewardObject.visible = false
  present.add(rewardObject)

  // Un halo discret s'allume quand le palier de vœux est atteint.
  const unlockGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture(), color: '#f3ca78', transparent: true,
    opacity: 0.025, blending: THREE.AdditiveBlending, depthWrite: false,
  }))
  unlockGlow.position.set(0, 0.15, 0.08)
  unlockGlow.scale.set(0.9, 0.9, 1)
  present.add(unlockGlow)

  present.position.set(...position)
  present.rotation.y = rotation
  present.scale.setScalar(1.25)
  present.userData.floatPhase = Math.random() * Math.PI * 2
  present.userData.baseY = present.position.y
  present.userData.baseRotationY = present.rotation.y
  present.userData.giftId = rewardConfig.id
  present.userData.unlockAt = rewardConfig.requiredWishes
  present.userData.reward = rewardConfig
  present.userData.lidPivot = lidPivot
  present.userData.rewardObject = rewardObject
  present.userData.rewardGlow = rewardGlow
  present.userData.unlockGlow = unlockGlow
  present.userData.openedAt = null
  present.userData.isUnlocked = false
  present.userData.isOpened = false
  scene.add(present)
  return present
}

function addLimbSegment(parent, start, end, radius, material, radialSegments = 10) {
  const startVector = new THREE.Vector3(...start)
  const endVector = new THREE.Vector3(...end)
  const direction = new THREE.Vector3().subVectors(endVector, startVector)
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.82, radius, direction.length(), radialSegments),
    material,
  )
  mesh.position.copy(startVector).add(endVector).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function addSanta(scene) {
  const santa = new THREE.Group()
  santa.name = 'Santa - Gardien des vœux'

  const red = new THREE.MeshStandardMaterial({ color: '#a92f3d', roughness: 0.58 })
  const redBright = new THREE.MeshStandardMaterial({ color: '#c23b49', roughness: 0.48 })
  const ivory = new THREE.MeshStandardMaterial({ color: '#f5eee1', roughness: 0.92 })
  const skin = new THREE.MeshStandardMaterial({ color: '#edb78e', roughness: 0.74 })
  const dark = new THREE.MeshStandardMaterial({ color: '#28212a', roughness: 0.72 })
  const gold = new THREE.MeshStandardMaterial({ color: '#e3bd70', metalness: 0.72, roughness: 0.25 })
  const beard = new THREE.MeshStandardMaterial({ color: '#fff9eb', roughness: 0.98 })

  // Bottes et jambes.
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.48, 12), red)
    leg.position.set(side * 0.17, 0.43, 0)
    leg.castShadow = true
    santa.add(leg)
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), dark)
    boot.scale.set(1.15, 0.64, 1.45)
    boot.position.set(side * 0.18, 0.14, 0.07)
    boot.castShadow = true
    santa.add(boot)
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.09, 12), ivory)
    cuff.position.set(side * 0.17, 0.61, 0)
    santa.add(cuff)
  }

  // Manteau en volume, ceinture et boucle dorée.
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.49, 0.92, 24, 1), redBright)
  coat.position.y = 1.02
  coat.castShadow = true
  coat.receiveShadow = true
  santa.add(coat)
  const coatHem = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 28), ivory)
  coatHem.rotation.x = Math.PI / 2
  coatHem.position.y = 0.58
  santa.add(coatHem)
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.065, 8, 28), dark)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 0.92
  santa.add(belt)
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.17, 0.055), gold)
  buckle.position.set(0, 0.92, 0.36)
  santa.add(buckle)
  const buckleInset = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.018), dark)
  buckleInset.position.set(0, 0.92, 0.394)
  santa.add(buckleInset)

  // Col, tête, barbe et moustache.
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.075, 8, 24), ivory)
  collar.rotation.x = Math.PI / 2
  collar.position.y = 1.46
  santa.add(collar)
  const head = new THREE.Group()
  head.position.set(0, 1.62, 0.035)
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.31, 22, 18), skin)
  face.scale.set(0.96, 1.08, 0.88)
  face.castShadow = true
  head.add(face)
  const beardMain = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 16), beard)
  beardMain.scale.set(1.02, 0.78, 0.72)
  beardMain.position.set(0, -0.19, 0.105)
  head.add(beardMain)
  const beardTip = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.38, 14), beard)
  beardTip.rotation.z = Math.PI
  beardTip.position.set(0, -0.43, 0.08)
  head.add(beardTip)
  for (const side of [-1, 1]) {
    const moustache = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), beard)
    moustache.scale.set(1.18, 0.66, 0.68)
    moustache.position.set(side * 0.105, -0.105, 0.285)
    moustache.rotation.z = side * -0.16
    head.add(moustache)
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), dark)
    eye.position.set(side * 0.105, 0.075, 0.276)
    head.add(eye)
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), new THREE.MeshStandardMaterial({ color: '#d78364', roughness: 0.5 }))
  nose.position.set(0, -0.015, 0.315)
  head.add(nose)
  santa.add(head)

  // Bonnet rouge incliné, bordure et pompon.
  const hat = new THREE.Group()
  hat.position.set(0, 1.91, 0)
  hat.rotation.z = -0.12
  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.13, 20), ivory)
  hatBase.position.y = 0.01
  hat.add(hatBase)
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.275, 0.58, 20), red)
  hatCone.position.set(0.025, 0.31, 0)
  hatCone.rotation.z = -0.19
  hatCone.castShadow = true
  hat.add(hatCone)
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), ivory)
  pompom.position.set(0.105, 0.61, 0)
  hat.add(pompom)
  santa.add(hat)

  // Bras gauche posé près du sac.
  const restingArm = new THREE.Group()
  restingArm.position.set(-0.36, 1.34, 0)
  addLimbSegment(restingArm, [0, 0, 0], [-0.22, -0.36, 0.04], 0.12, redBright)
  const restingCuff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), ivory)
  restingCuff.position.set(-0.22, -0.36, 0.04)
  restingArm.add(restingCuff)
  const restingGlove = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), red)
  restingGlove.position.set(-0.24, -0.49, 0.08)
  restingArm.add(restingGlove)
  santa.add(restingArm)

  // Bras droit articulé : il salue doucement les visiteurs.
  const waveArm = new THREE.Group()
  waveArm.position.set(0.35, 1.34, 0)
  addLimbSegment(waveArm, [0, 0, 0], [0.25, 0.39, 0.015], 0.125, redBright)
  const waveCuff = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), ivory)
  waveCuff.position.set(0.25, 0.39, 0.015)
  waveArm.add(waveCuff)
  const glove = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), skin)
  glove.position.set(0.29, 0.52, 0.035)
  waveArm.add(glove)
  const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skin)
  thumb.position.set(0.39, 0.48, 0.09)
  waveArm.add(thumb)
  waveArm.rotation.z = -0.12
  santa.add(waveArm)
  santa.userData.waveArm = waveArm

  // Sac de cadeaux dans le dos, partiellement visible sur le côté.
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.43, 18, 14), new THREE.MeshStandardMaterial({ color: '#79503a', roughness: 0.9 }))
  sack.scale.set(0.86, 1.12, 0.8)
  sack.position.set(-0.43, 1.04, -0.25)
  sack.castShadow = true
  santa.add(sack)
  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 18), gold)
  sackTie.rotation.x = Math.PI / 2
  sackTie.position.set(-0.43, 1.43, -0.23)
  santa.add(sackTie)

  santa.position.set(-2.92, 0.05, 1.34)
  santa.scale.setScalar(0.92)
  santa.userData.baseY = santa.position.y
  santa.userData.cheerUntil = 0
  scene.add(santa)

  const lantern = new THREE.Group()
  lantern.position.set(-3.55, 0.02, 1.35)
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 12), dark)
  lanternBase.position.y = 0.08
  lantern.add(lanternBase)
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.39, 8), new THREE.MeshPhysicalMaterial({ color: '#f5c56d', transparent: true, opacity: 0.34, roughness: 0.18, metalness: 0.1 }))
  lanternGlass.position.y = 0.32
  lantern.add(lanternGlass)
  const lanternTop = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 8), gold)
  lanternTop.position.y = 0.6
  lantern.add(lanternTop)
  const lanternLight = new THREE.PointLight('#ffc86d', 0.48, 2.6, 2)
  lanternLight.position.y = 0.35
  lantern.add(lanternLight)
  scene.add(lantern)
  santa.userData.lantern = lantern

  return santa
}

function addSnowman(scene) {
  const snowman = new THREE.Group()
  snowman.name = 'Bonhomme de neige'
  const snow = new THREE.MeshPhysicalMaterial({ color: '#f5f8fb', roughness: 0.84, clearcoat: 0.14 })
  const coal = new THREE.MeshStandardMaterial({ color: '#252b35', roughness: 0.82 })
  const twig = new THREE.MeshStandardMaterial({ color: '#704a32', roughness: 0.94 })
  const red = new THREE.MeshStandardMaterial({ color: '#b83d49', roughness: 0.58 })
  const black = new THREE.MeshStandardMaterial({ color: '#1e2530', roughness: 0.62 })
  const gold = new THREE.MeshStandardMaterial({ color: '#e7c67d', metalness: 0.55, roughness: 0.32 })

  const lower = new THREE.Mesh(new THREE.SphereGeometry(0.43, 24, 18), snow)
  lower.position.y = 0.43
  lower.castShadow = true
  lower.receiveShadow = true
  snowman.add(lower)
  const middle = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 16), snow)
  middle.position.y = 1.02
  middle.castShadow = true
  snowman.add(middle)
  const head = new THREE.Group()
  head.position.y = 1.53
  const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 18), snow)
  headBall.castShadow = true
  head.add(headBall)

  // Yeux et sourire en petits morceaux de charbon.
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), coal)
    eye.position.set(side * 0.085, 0.055, 0.218)
    head.add(eye)
  }
  for (let index = 0; index < 5; index += 1) {
    const angle = Math.PI * 0.18 + (index / 4) * Math.PI * 0.64
    const smile = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), coal)
    smile.position.set(Math.cos(angle) * 0.105, -0.045 - Math.sin(angle) * 0.045, 0.22)
    head.add(smile)
  }

  const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.3, 10), new THREE.MeshStandardMaterial({ color: '#e58c3b', roughness: 0.62 }))
  carrot.rotation.x = Math.PI / 2
  carrot.position.set(0, -0.015, 0.34)
  head.add(carrot)
  snowman.add(head)
  snowman.userData.head = head

  // Chapeau haut-de-forme.
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.055, 20), black)
  brim.position.y = 1.78
  snowman.add(brim)
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.22, 0.43, 18), black)
  crown.position.set(0, 1.99, 0)
  crown.castShadow = true
  snowman.add(crown)
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.224, 0.224, 0.075, 18), red)
  hatBand.position.y = 1.84
  snowman.add(hatBand)

  // Écharpe rouge, boucle autour du cou et pan retombant.
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.075, 10, 24), red)
  scarfRing.rotation.x = Math.PI / 2
  scarfRing.position.y = 1.29
  snowman.add(scarfRing)
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.48, 0.075), red)
  scarfTail.position.set(0.18, 1.02, 0.23)
  scarfTail.rotation.z = -0.16
  scarfTail.castShadow = true
  snowman.add(scarfTail)
  const scarfFringe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.08), gold)
  scarfFringe.position.set(0.18, 0.79, 0.23)
  snowman.add(scarfFringe)

  // Boutons de charbon sur le ventre.
  for (const y of [1.0, 0.77, 0.54]) {
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), coal)
    button.position.set(-0.035, y, 0.285)
    snowman.add(button)
  }

  // Bras en petites branches, avec extrémités fourchues.
  const armRefs = []
  for (const side of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(side * 0.27, 1.08, 0)
    const endX = side * 0.47
    addLimbSegment(arm, [0, 0, 0], [endX, 0.24, 0], 0.045, twig, 7)
    addLimbSegment(arm, [endX * 0.72, 0.18, 0], [endX * 0.98, 0.38, 0], 0.026, twig, 6)
    addLimbSegment(arm, [endX * 0.78, 0.2, 0], [endX * 0.62, 0.42, 0], 0.023, twig, 6)
    snowman.add(arm)
    armRefs.push(arm)
  }
  snowman.userData.arms = armRefs
  snowman.position.set(2.92, 0.03, 1.3)
  snowman.scale.setScalar(0.94)
  snowman.userData.baseY = snowman.position.y
  snowman.userData.cheerUntil = 0
  scene.add(snowman)

  const snowGlow = new THREE.PointLight('#d9edff', 0.26, 2.5, 2)
  snowGlow.position.set(0, 1.28, 0.48)
  snowman.add(snowGlow)
  return snowman
}


function addReindeer(parent, x, z, scale, index, legRefs) {
  const deer = new THREE.Group()
  deer.position.set(x, 0, z)
  deer.scale.setScalar(scale)

  const coat = new THREE.MeshStandardMaterial({ color: index === 0 ? '#855437' : '#795039', roughness: 0.88 })
  const lightCoat = new THREE.MeshStandardMaterial({ color: '#b98658', roughness: 0.82 })
  const dark = new THREE.MeshStandardMaterial({ color: '#30231d', roughness: 0.78 })
  const antler = new THREE.MeshStandardMaterial({ color: '#d8bd8a', roughness: 0.72 })
  const red = new THREE.MeshStandardMaterial({ color: '#b93240', roughness: 0.48, metalness: 0.08 })

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), coat)
  torso.scale.set(1.48, 0.72, 0.72)
  torso.position.set(0, 0.72, 0)
  torso.castShadow = true
  deer.add(torso)

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), lightCoat)
  chest.scale.set(0.82, 1.16, 0.82)
  chest.position.set(0.35, 0.79, 0)
  chest.castShadow = true
  deer.add(chest)

  addLimbSegment(deer, [0.25, 0.82, 0], [0.48, 1.2, 0], 0.105, coat, 9)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), lightCoat)
  head.scale.set(1.12, 0.92, 0.85)
  head.position.set(0.52, 1.25, 0)
  head.castShadow = true
  deer.add(head)

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), lightCoat)
  muzzle.scale.set(1.2, 0.74, 0.8)
  muzzle.position.set(0.68, 1.17, 0.035)
  deer.add(muzzle)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(index === 0 ? 0.075 : 0.045, 12, 10), index === 0 ? red : dark)
  nose.position.set(0.78, 1.18, 0.07)
  deer.add(nose)

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), dark)
  eye.position.set(0.57, 1.29, 0.16)
  deer.add(eye)

  // Bois ramifiés, visibles en silhouette sur le ciel.
  addLimbSegment(deer, [0.43, 1.39, -0.035], [0.37, 1.58, -0.04], 0.026, antler, 6)
  addLimbSegment(deer, [0.37, 1.53, -0.04], [0.25, 1.62, -0.04], 0.019, antler, 6)
  addLimbSegment(deer, [0.37, 1.53, -0.04], [0.4, 1.7, -0.04], 0.018, antler, 6)
  addLimbSegment(deer, [0.59, 1.39, -0.035], [0.65, 1.58, -0.04], 0.026, antler, 6)
  addLimbSegment(deer, [0.65, 1.53, -0.04], [0.77, 1.62, -0.04], 0.019, antler, 6)
  addLimbSegment(deer, [0.65, 1.53, -0.04], [0.62, 1.7, -0.04], 0.018, antler, 6)

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.027, 7, 16), red)
  collar.position.set(0.35, 1.0, 0)
  collar.rotation.x = Math.PI / 2
  deer.add(collar)
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshStandardMaterial({ color: '#f4d078', metalness: 0.78, roughness: 0.22, emissive: '#8a5b20', emissiveIntensity: 0.18 }))
  bell.position.set(0.37, 0.94, 0.16)
  deer.add(bell)

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lightCoat)
  tail.scale.set(0.72, 0.82, 0.72)
  tail.position.set(-0.48, 0.83, 0)
  deer.add(tail)

  // Quatre jambes articulées pour une foulée légère pendant le passage.
  for (const legX of [-0.28, 0.28]) {
    for (const legZ of [-0.12, 0.12]) {
      const leg = new THREE.Group()
      leg.position.set(legX, 0.61, legZ)
      addLimbSegment(leg, [0, 0, 0], [0.015, -0.34, 0], 0.052, coat, 7)
      const hoof = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), dark)
      hoof.scale.set(1.05, 0.62, 0.9)
      hoof.position.set(0.02, -0.34, 0)
      leg.add(hoof)
      deer.add(leg)
      legRefs.push(leg)
    }
  }

  parent.add(deer)
  return deer
}

function addSantaSleigh(scene) {
  const flight = new THREE.Group()
  flight.name = 'Traîneau du Père Noël'
  const legRefs = []

  const red = new THREE.MeshStandardMaterial({ color: '#a92e3d', roughness: 0.42, metalness: 0.16 })
  const redLight = new THREE.MeshStandardMaterial({ color: '#d04a4e', roughness: 0.38, metalness: 0.12 })
  const gold = new THREE.MeshStandardMaterial({ color: '#efc66f', metalness: 0.78, roughness: 0.22, emissive: '#6d4718', emissiveIntensity: 0.16 })
  const ivory = new THREE.MeshStandardMaterial({ color: '#f5ead9', roughness: 0.86 })
  const dark = new THREE.MeshStandardMaterial({ color: '#352b2a', roughness: 0.72 })

  // Corps du traîneau : profil galbé et bordure dorée.
  const bodyShape = new THREE.Shape()
  bodyShape.moveTo(-0.92, 0.08)
  bodyShape.lineTo(0.58, 0.08)
  bodyShape.quadraticCurveTo(0.94, 0.13, 1.02, 0.43)
  bodyShape.quadraticCurveTo(0.78, 0.35, 0.66, 0.53)
  bodyShape.lineTo(0.52, 0.42)
  bodyShape.quadraticCurveTo(0.4, 0.28, 0.18, 0.28)
  bodyShape.lineTo(-0.72, 0.28)
  bodyShape.closePath()
  const bodyGeometry = new THREE.ExtrudeGeometry(bodyShape, { depth: 0.34, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.045, bevelThickness: 0.045, curveSegments: 10 })
  bodyGeometry.translate(0, 0, -0.17)
  const body = new THREE.Mesh(bodyGeometry, red)
  body.position.set(-1.55, 0.38, 0)
  body.castShadow = true
  flight.add(body)

  const sideTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.73, 0.028, 7, 36, Math.PI * 0.92),
    gold,
  )
  sideTrim.position.set(-1.48, 0.48, 0.19)
  sideTrim.rotation.z = Math.PI * 0.98
  flight.add(sideTrim)

  const runnerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.52, 0.18, 0.18),
    new THREE.Vector3(-2.22, 0.04, 0.18),
    new THREE.Vector3(-1.25, 0.02, 0.18),
    new THREE.Vector3(-0.65, 0.16, 0.18),
    new THREE.Vector3(-0.52, 0.39, 0.18),
  ])
  const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 42, 0.035, 8, false), gold)
  flight.add(runner)
  const farRunner = runner.clone()
  farRunner.position.z = -0.36
  flight.add(farRunner)

  // Petit dossier capitonné.
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.4), redLight)
  seatBack.position.set(-2.13, 0.95, 0)
  seatBack.rotation.z = -0.12
  seatBack.castShadow = true
  flight.add(seatBack)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.42), gold)
  seat.position.set(-1.62, 0.78, 0)
  flight.add(seat)

  // Père Noël miniature assis dans le traîneau.
  const rider = new THREE.Group()
  const coat = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), redLight)
  coat.scale.set(0.94, 1.18, 0.82)
  coat.position.y = 1.08
  rider.add(coat)
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: '#e9b38d', roughness: 0.72 }))
  face.position.set(0.03, 1.48, 0.04)
  rider.add(face)
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), ivory)
  beard.scale.set(1.1, 0.75, 0.85)
  beard.position.set(0.03, 1.31, 0.16)
  rider.add(beard)
  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.09, 14), ivory)
  hatBase.position.y = 1.68
  rider.add(hatBase)
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 14), red)
  hat.position.set(0.035, 1.91, 0)
  hat.rotation.z = -0.12
  rider.add(hat)
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), ivory)
  pom.position.set(0.08, 2.11, 0)
  rider.add(pom)
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshStandardMaterial({ color: '#8b5738', roughness: 0.9 }))
  sack.scale.set(1.1, 1.25, 0.9)
  sack.position.set(-0.5, 1.1, -0.04)
  rider.add(sack)
  rider.position.set(-1.7, 0.58, 0.015)
  rider.scale.setScalar(0.58)
  flight.add(rider)

  // Attelage : traits dorés entre le traîneau et l'attelage de rennes.
  const harnessCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.65, 0.73, 0.02),
    new THREE.Vector3(-0.1, 0.8, 0.02),
    new THREE.Vector3(0.35, 0.78, 0.02),
    new THREE.Vector3(0.72, 0.75, 0.02),
  ])
  flight.add(new THREE.Mesh(new THREE.TubeGeometry(harnessCurve, 24, 0.018, 6, false), gold))

  const reindeerPositions = [
    [0.28, 0.05, 0.62],
    [1.08, -0.04, 0.58],
    [1.88, 0.04, 0.55],
  ]
  reindeerPositions.forEach(([x, z, scale], index) => addReindeer(flight, x, z, scale, index, legRefs))

  // Petite guirlande lumineuse qui relie les rennes.
  const reins = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, 0.96, 0.05),
    new THREE.Vector3(0.72, 1.08, 0.03),
    new THREE.Vector3(1.48, 0.96, 0.03),
    new THREE.Vector3(2.55, 0.98, 0.02),
  ])
  flight.add(new THREE.Mesh(new THREE.TubeGeometry(reins, 36, 0.012, 6, false), gold))

  // Traînée lumineuse discrète derrière le traîneau.
  const trailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.25, 0.42, -0.16),
    new THREE.Vector3(-3.55, 0.22, -0.16),
    new THREE.Vector3(-2.92, 0.4, -0.16),
    new THREE.Vector3(-2.45, 0.27, -0.16),
  ])
  const trailMaterial = new THREE.MeshBasicMaterial({ color: '#f7d58d', transparent: true, opacity: 0.48 })
  const trail = new THREE.Mesh(new THREE.TubeGeometry(trailCurve, 32, 0.018, 6, false), trailMaterial)
  flight.add(trail)

  const sparkleMaterial = new THREE.MeshBasicMaterial({ color: '#ffe8a9' })
  for (let index = 0; index < 7; index += 1) {
    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(index % 2 === 0 ? 0.035 : 0.022, 8, 6), sparkleMaterial)
    sparkle.position.set(-2.7 - index * 0.22, 0.24 + Math.sin(index * 1.4) * 0.16, -0.11)
    sparkle.userData.phase = index * 0.8
    flight.add(sparkle)
  }

  const glow = new THREE.PointLight('#ffd58c', 0.52, 4.5, 2)
  glow.position.set(-1.4, 1.15, 0.5)
  flight.add(glow)

  flight.scale.setScalar(0.88)
  flight.position.set(-13, 5.95, -3.7)
  flight.visible = false
  flight.userData.baseY = 5.95
  flight.userData.legRefs = legRefs
  flight.userData.trail = trail
  scene.add(flight)
  return flight
}


function addVillagePine(parent, x, z, scale = 1, phase = 0) {
  const tree = new THREE.Group()
  tree.position.set(x, 0, z)
  tree.scale.setScalar(scale)
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#60432f', roughness: 0.95 })
  const foliageMaterials = [
    new THREE.MeshStandardMaterial({ color: '#123f35', roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: '#185344', roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: '#1d634c', roughness: 0.94 }),
  ]
  const snowMaterial = new THREE.MeshStandardMaterial({ color: '#e9f0f5', roughness: 0.98 })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.7, 7), trunkMaterial)
  trunk.position.y = 0.34
  tree.add(trunk)

  const tiers = [
    { radius: 0.72, height: 1.15, y: 0.9 },
    { radius: 0.56, height: 1.05, y: 1.48 },
    { radius: 0.39, height: 0.92, y: 2.02 },
  ]
  tiers.forEach((tier, index) => {
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(tier.radius, tier.height, 9, 1), foliageMaterials[(index + Math.round(phase)) % foliageMaterials.length])
    foliage.position.y = tier.y
    foliage.rotation.y = phase * 0.4 + index * 0.16
    foliage.castShadow = false
    tree.add(foliage)

    // Quelques plaques de neige reposent sur les extrémités des branches.
    for (let patch = 0; patch < 4; patch += 1) {
      const angle = (patch / 4) * Math.PI * 2 + index * 0.58 + phase
      const radius = tier.radius * (0.62 + (patch % 2) * 0.12)
      const snowPatch = new THREE.Mesh(new THREE.SphereGeometry(0.12 + index * 0.015, 8, 6), snowMaterial)
      snowPatch.scale.set(1.55, 0.34, 0.78)
      snowPatch.position.set(Math.sin(angle) * radius, tier.y - tier.height * 0.22, Math.cos(angle) * radius)
      tree.add(snowPatch)
    }
  })

  parent.add(tree)
  return tree
}

function addVillageWindow(parent, x, y, z, width = 0.48, height = 0.58) {
  const frameMaterial = new THREE.MeshStandardMaterial({ color: '#593b2d', roughness: 0.86 })
  const paneMaterial = new THREE.MeshStandardMaterial({
    color: '#ffd98d', emissive: '#ffb94f', emissiveIntensity: 1.35,
    roughness: 0.34, metalness: 0.02,
  })
  const window = new THREE.Group()
  window.position.set(x, y, z)
  const pane = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, height * 0.84, 0.035), paneMaterial)
  window.add(pane)
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.055, 0.09), frameMaterial)
  const bottom = top.clone()
  top.position.y = height / 2
  bottom.position.y = -height / 2
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.055, height, 0.09), frameMaterial)
  const right = left.clone()
  left.position.x = -width / 2
  right.position.x = width / 2
  const cross = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.035, 0.08), frameMaterial)
  window.add(top, bottom, left, right, cross)
  parent.add(window)
  return paneMaterial
}

function addVillageSmoke(parent, position) {
  const count = 11
  const positions = new Float32Array(count * 3)
  const phases = Array.from({ length: count }, (_, index) => index / count)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.PointsMaterial({
    color: '#dbe3eb', size: 0.19, transparent: true, opacity: 0.22,
    depthWrite: false, sizeAttenuation: true,
  })
  const smoke = new THREE.Points(geometry, material)
  smoke.position.set(...position)
  smoke.frustumCulled = false
  smoke.userData.phases = phases
  parent.add(smoke)
  return smoke
}

function addVillageCabin(parent, options = {}) {
  const {
    x = 0, z = -7, scale = 1, wall = '#654331', roof = '#26384c',
    trim = '#e6d6bd', light = '#ffd28b', chimney = true,
  } = options
  const cabin = new THREE.Group()
  cabin.position.set(x, -0.02, z)
  cabin.scale.setScalar(scale)

  const wallMaterial = new THREE.MeshStandardMaterial({ color: wall, roughness: 0.94 })
  const roofMaterial = new THREE.MeshStandardMaterial({ color: roof, roughness: 0.88 })
  const snowMaterial = new THREE.MeshStandardMaterial({ color: '#eaf0f4', roughness: 0.98 })
  const trimMaterial = new THREE.MeshStandardMaterial({ color: trim, roughness: 0.82 })
  const doorMaterial = new THREE.MeshStandardMaterial({ color: '#3d302d', roughness: 0.9 })

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.35, 1.62), wallMaterial)
  body.position.y = 0.72
  body.castShadow = false
  cabin.add(body)

  // Pignon triangulaire visible depuis la scène.
  const gableShape = new THREE.Shape()
  gableShape.moveTo(-1.19, 1.33)
  gableShape.lineTo(0, 2.28)
  gableShape.lineTo(1.19, 1.33)
  gableShape.closePath()
  const gable = new THREE.Mesh(new THREE.ShapeGeometry(gableShape), wallMaterial)
  gable.position.z = 0.815
  cabin.add(gable)

  // Deux pans de toiture inclinés, avec une fine couche de neige.
  const roofPanels = [
    { x: -0.54, angle: 0.58 },
    { x: 0.54, angle: -0.58 },
  ]
  roofPanels.forEach(({ x: roofX, angle }) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.17, 1.92), roofMaterial)
    panel.position.set(roofX, 1.78, -0.02)
    panel.rotation.z = angle
    cabin.add(panel)
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(1.57, 0.075, 1.94), snowMaterial)
    snowCap.position.set(roofX, 1.89, -0.02)
    snowCap.rotation.z = angle
    cabin.add(snowCap)
  })

  // Porte et fenêtres chaudes.
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.95, 0.075), doorMaterial)
  door.position.set(0.04, 0.49, 0.85)
  cabin.add(door)
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: '#e8c477', metalness: 0.78, roughness: 0.24 }))
  doorKnob.position.set(0.22, 0.48, 0.9)
  cabin.add(doorKnob)

  const leftPane = addVillageWindow(cabin, -0.69, 0.94, 0.84, 0.48, 0.57)
  const rightPane = addVillageWindow(cabin, 0.69, 0.94, 0.84, 0.48, 0.57)

  // Petit auvent au-dessus de la porte.
  const awning = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.43), roofMaterial)
  awning.position.set(0.04, 1.08, 1.01)
  awning.rotation.x = -0.12
  cabin.add(awning)
  const awningSnow = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.045, 0.45), snowMaterial)
  awningSnow.position.set(0.04, 1.14, 1.01)
  awningSnow.rotation.x = -0.12
  cabin.add(awningSnow)

  // Couronne de Noël sur la façade.
  const wreath = new THREE.Group()
  wreath.position.set(0.05, 1.62, 0.88)
  const wreathRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 7, 22), new THREE.MeshStandardMaterial({ color: '#1d6848', roughness: 0.82 }))
  wreath.add(wreathRing)
  for (let leaf = 0; leaf < 8; leaf += 1) {
    const angle = (leaf / 8) * Math.PI * 2
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: leaf % 2 ? '#a83240' : '#d9b56c', roughness: 0.42 }))
    berry.position.set(Math.cos(angle) * 0.17, Math.sin(angle) * 0.17, 0.025)
    wreath.add(berry)
  }
  const wreathBow = new THREE.Mesh(new THREE.SphereGeometry(0.065, 9, 7), new THREE.MeshStandardMaterial({ color: '#b63745', roughness: 0.46 }))
  wreathBow.position.set(0, -0.2, 0.035)
  wreath.add(wreathBow)
  cabin.add(wreath)

  // Guirlande de façade avec ampoules chaudes.
  const garlandPoints = []
  for (let index = 0; index <= 24; index += 1) {
    const t = index / 24
    garlandPoints.push(new THREE.Vector3(-1.13 + t * 2.26, 1.36 - Math.sin(t * Math.PI) * 0.13, 0.88))
  }
  const garland = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPoints), 32, 0.018, 5, false),
    new THREE.MeshStandardMaterial({ color: '#1d6348', roughness: 0.86 }),
  )
  cabin.add(garland)
  for (let index = 0; index < 9; index += 1) {
    const t = index / 8
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 6),
      new THREE.MeshStandardMaterial({ color: light, emissive: light, emissiveIntensity: 1.15, roughness: 0.22 }),
    )
    bulb.position.set(-1.1 + t * 2.2, 1.34 - Math.sin(t * Math.PI) * 0.13, 0.9)
    cabin.add(bulb)
  }

  let smoke = null
  if (chimney) {
    const chimneyBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.76, 0.38), roofMaterial)
    chimneyBody.position.set(0.7, 2.15, -0.38)
    cabin.add(chimneyBody)
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.48), snowMaterial)
    chimneyCap.position.set(0.7, 2.55, -0.38)
    cabin.add(chimneyCap)
    smoke = addVillageSmoke(cabin, [0.7, 2.61, -0.38])
  }

  const windowGlow = new THREE.PointLight(light, 0.55, 4.5, 2)
  windowGlow.position.set(0, 1.1, 1.25)
  cabin.add(windowGlow)
  windowGlow.userData.baseIntensity = 0.55
  windowGlow.userData.phase = x * 0.7

  parent.add(cabin)
  return { group: cabin, smoke, windowGlow, panes: [leftPane, rightPane] }
}

function addVillageLantern(parent, x, z, scale = 1) {
  const lantern = new THREE.Group()
  lantern.position.set(x, 0, z)
  lantern.scale.setScalar(scale)
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#273447', metalness: 0.7, roughness: 0.34 })
  const gold = new THREE.MeshStandardMaterial({ color: '#d7b36e', metalness: 0.72, roughness: 0.26 })
  const glass = new THREE.MeshStandardMaterial({ color: '#ffd990', emissive: '#ffbe61', emissiveIntensity: 0.58, transparent: true, opacity: 0.76, roughness: 0.2 })

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.12, 8), darkMetal)
  base.position.y = 0.09
  lantern.add(base)
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.76, 8), darkMetal)
  post.position.y = 0.5
  lantern.add(post)
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.5, 0.38), glass)
  chamber.position.y = 1.08
  lantern.add(chamber)
  for (const side of [-1, 1]) {
    for (const depth of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.56, 0.035), gold)
      bar.position.set(side * 0.19, 1.08, depth * 0.19)
      lantern.add(bar)
    }
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.24, 4), darkMetal)
  cap.position.y = 1.45
  cap.rotation.y = Math.PI / 4
  lantern.add(cap)
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 9, 7), gold)
  finial.position.y = 1.6
  lantern.add(finial)
  const pointLight = new THREE.PointLight('#ffc979', 0.65, 4.2, 2)
  pointLight.position.y = 1.05
  lantern.add(pointLight)
  pointLight.userData.baseIntensity = 0.65
  pointLight.userData.phase = x * 1.4
  parent.add(lantern)
  return pointLight
}

function addChristmasVillage(scene) {
  const root = new THREE.Group()
  root.name = 'Village de Noël enneigé'

  const snowMaterial = new THREE.MeshStandardMaterial({ color: '#dce7f0', roughness: 0.99 })
  const distantSnowMaterial = new THREE.MeshStandardMaterial({ color: '#aabbd0', roughness: 1 })
  const hillPositions = [
    [-7.4, -0.18, -7.8, 3.1, 0.3, 1.45],
    [-2.2, -0.24, -9.2, 3.6, 0.26, 1.55],
    [3.2, -0.2, -8.7, 3.8, 0.3, 1.55],
    [8.1, -0.18, -7.8, 3.0, 0.34, 1.4],
  ]
  hillPositions.forEach(([x, y, z, sx, sy, sz], index) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), index % 2 ? distantSnowMaterial : snowMaterial)
    hill.position.set(x, y, z)
    hill.scale.set(sx, sy, sz)
    root.add(hill)
  })

  // Chalets à différentes profondeurs pour donner un véritable effet de village.
  const leftCabin = addVillageCabin(root, { x: -5.35, z: -7.15, scale: 1.02, wall: '#694a36', roof: '#263a52' })
  const rightCabin = addVillageCabin(root, { x: 5.45, z: -8.05, scale: 0.86, wall: '#78503a', roof: '#314258', trim: '#e5d6bf' })
  const distantCabin = addVillageCabin(root, { x: 9.3, z: -10.2, scale: 0.58, wall: '#594638', roof: '#263547', chimney: false })

  const pines = [
    [-9.0, -6.4, 0.92], [-7.45, -5.5, 0.78], [-4.0, -9.0, 0.82],
    [-2.9, -7.3, 0.62], [3.25, -8.9, 0.68], [4.35, -6.9, 0.75],
    [7.35, -6.6, 0.92], [8.75, -8.0, 0.76], [10.4, -9.4, 0.72],
  ]
  pines.forEach(([x, z, scale], index) => addVillagePine(root, x, z, scale, index * 0.47))

  // Quelques lanternes jalonnent le chemin entre les chalets et le sapin.
  const lanternLights = [
    addVillageLantern(root, -4.35, -4.55, 0.76),
    addVillageLantern(root, 4.55, -5.0, 0.78),
    addVillageLantern(root, -7.15, -6.05, 0.62),
  ]

  const pathCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.7, 0.025, -4.7),
    new THREE.Vector3(-3.8, 0.03, -5.2),
    new THREE.Vector3(-1.5, 0.025, -5.85),
    new THREE.Vector3(0.9, 0.025, -6.05),
    new THREE.Vector3(3.8, 0.03, -5.55),
    new THREE.Vector3(5.9, 0.025, -4.8),
  ])
  const path = new THREE.Mesh(
    new THREE.TubeGeometry(pathCurve, 64, 0.13, 7, false),
    new THREE.MeshStandardMaterial({ color: '#b5c4d2', roughness: 1, metalness: 0.02 }),
  )
  root.add(path)

  const smokePlumes = [leftCabin.smoke, rightCabin.smoke].filter(Boolean)
  const windowLights = [leftCabin.windowGlow, rightCabin.windowGlow, distantCabin.windowGlow]
  scene.add(root)
  return { root, smokePlumes, lanternLights, windowLights }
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

  const presentGroups = [
    addPresent(scene, [-1.12, 0.42, 1.82], '#a73e4d', -0.18, GIFT_REWARDS[0]),
    addPresent(scene, [0.95, 0.42, 1.78], '#c89645', 0.16, GIFT_REWARDS[1]),
    addPresent(scene, [1.34, 0.38, 1.08], '#286b59', 0.32, GIFT_REWARDS[2]),
    addPresent(scene, [-0.23, 0.33, 2.12], '#e5d9c3', -0.04, GIFT_REWARDS[3]),
  ]

  // Personnages secondaires : le Père Noël accueille à gauche, le bonhomme de
  // neige accompagne le sapin à droite. Les silhouettes restent modestes pour
  // ne pas concurrencer les décorations ni les vœux.
  const santa = addSanta(scene)
  const snowman = addSnowman(scene)
  const santaSleigh = addSantaSleigh(scene)
  const village = addChristmasVillage(scene)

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

  return { tree, core, bulbs, bulbBaseColors, star, starLight, starGlow, starField, lighting, ornaments, flakeGeometry, snowflakeTopper, angelTopper, santa, snowman, santaSleigh, presentGroups, village }
}

export default function Tree({ lit, wishes, picked, onPick, canvasRef, settings = {}, wishCount = 0, openedGiftIds = [], onGiftOpen, onGiftLocked }) {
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
  const onGiftOpenRef = useRef(onGiftOpen)
  const onGiftLockedRef = useRef(onGiftLocked)
  const wishCountRef = useRef(wishCount)
  const openedGiftIdsRef = useRef(openedGiftIds)
  const fallbackGroupRef = useRef(null)
  const fallbackDragRef = useRef({ pointerId: null, lastX: 0, lastY: 0, moved: false, yaw: 0, wishId: null })
  const renderedWishIdsRef = useRef(new Set())
  const ornamentsInitializedRef = useRef(false)
  const [webglUnavailable, setWebglUnavailable] = useState(false)

  useEffect(() => {
    onPickRef.current = onPick
    onGiftOpenRef.current = onGiftOpen
    onGiftLockedRef.current = onGiftLocked
    wishCountRef.current = wishCount
    openedGiftIdsRef.current = openedGiftIds
  }, [onPick, onGiftOpen, onGiftLocked, wishCount, openedGiftIds])

  useEffect(() => {
    const current = sceneRef.current
    if (!current) return
    current.presentGroups.forEach(present => {
      present.userData.isUnlocked = wishCount >= present.userData.unlockAt
      if (openedGiftIds.includes(present.userData.giftId) && !present.userData.isOpened) {
        present.userData.isOpened = true
        present.userData.openedAt = current.clock.getElapsedTime()
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches && present.userData.isOpened) {
        present.userData.lidPivot.rotation.x = 1.32
        present.userData.rewardObject.visible = true
        present.userData.rewardObject.position.y = 0.2
        present.userData.rewardGlow.material.opacity = 0.42
      }
    })
    current.renderer.render(current.scene, current.camera)
  }, [wishCount, openedGiftIds])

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

    const { tree, core, bulbs, bulbBaseColors, star, starLight, starGlow, starField, lighting, ornaments, flakeGeometry, santa, snowman, santaSleigh, presentGroups, village } = createScene(scene, normalizedSettings)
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
      const characterScale = narrow ? 0.72 : 0.92
      santa.userData.layoutScale = characterScale
      santa.scale.setScalar(characterScale)
      santa.position.x = narrow ? -2.12 : -2.92
      if (santa.userData.lantern) santa.userData.lantern.position.x = narrow ? -2.62 : -3.55
      snowman.userData.layoutScale = narrow ? 0.76 : 0.94
      snowman.scale.setScalar(snowman.userData.layoutScale)
      snowman.position.x = narrow ? 2.12 : 2.92
      santaSleigh.scale.setScalar(narrow ? 0.62 : width < 980 ? 0.76 : 0.88)
      // Le village reste lisible sur mobile sans empiéter sur le sapin et ses personnages.
      const villageScale = narrow ? 0.78 : width < 980 ? 0.9 : 1
      village.root.scale.set(villageScale, narrow ? 0.86 : villageScale, villageScale)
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
    const intersectMascot = event => {
      const bounds = canvas.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      if (raycaster.intersectObject(santa, true).length) return 'santa'
      if (raycaster.intersectObject(snowman, true).length) return 'snowman'
      return null
    }
    const intersectGift = event => {
      const bounds = canvas.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(presentGroups, true)
      for (const hit of hits) {
        let object = hit.object
        while (object && !object.userData.giftId) object = object.parent
        if (object?.userData.giftId) return object
      }
      return null
    }
    const pickWish = event => {
      const hit = intersectWish(event)
      if (hit) {
        let object = hit.object
        while (object && !object.userData.wish) object = object.parent
        if (object?.userData.wish) {
          onPickRef.current(object.userData.wish)
          return
        }
      }
      const gift = intersectGift(event)
      if (gift) {
        if (wishCountRef.current < gift.userData.unlockAt) {
          onGiftLockedRef.current?.({
            giftId: gift.userData.giftId,
            requiredWishes: gift.userData.unlockAt,
            currentWishes: wishCountRef.current,
          })
          return
        }
        if (!gift.userData.isOpened) gift.userData.openedAt = clock.getElapsedTime()
        gift.userData.isOpened = true
        if (reducedMotion) {
          gift.userData.lidPivot.rotation.x = 1.32
          gift.userData.rewardObject.visible = true
          gift.userData.rewardObject.position.y = 0.2
          gift.userData.rewardGlow.material.opacity = 0.42
          renderer.render(scene, camera)
        }
        onGiftOpenRef.current?.(gift.userData.reward)
        return
      }
      const mascot = intersectMascot(event)
      if (mascot === 'santa') {
        santa.userData.cheerUntil = clock.getElapsedTime() + 3.2
        snowman.userData.cheerUntil = clock.getElapsedTime() + 1.6
      } else if (mascot === 'snowman') {
        snowman.userData.cheerUntil = clock.getElapsedTime() + 3.2
        santa.userData.cheerUntil = clock.getElapsedTime() + 1.6
      }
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
      const giftHit = intersectGift(event)
      canvas.style.cursor = hit || giftHit || intersectMascot(event) ? 'pointer' : 'grab'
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
    presentGroups.forEach(present => {
      const opened = openedGiftIdsRef.current.includes(present.userData.giftId)
      present.userData.isUnlocked = wishCountRef.current >= present.userData.unlockAt
      present.userData.isOpened = opened
      if (opened) {
        present.userData.lidPivot.rotation.x = 1.32
        present.userData.rewardObject.visible = true
        present.userData.rewardObject.position.y = 0.2
        present.userData.rewardGlow.material.opacity = 0.42
      }
    })
    sceneRef.current = { scene, camera, renderer, tree, core, bulbs, star, starLight, starGlow, starField, lighting, ornaments, clock, santa, snowman, santaSleigh, presentGroups, village }

    if (reducedMotion) {
      // L'animation aérienne est figée pour respecter la préférence de mouvement réduit.
      santaSleigh.visible = true
      santaSleigh.position.set(3.4, santaSleigh.userData.baseY, -3.7)
      renderer.render(scene, camera)
    } else {
      const animate = () => {
        frame = window.requestAnimationFrame(animate)
        const delta = Math.min(clock.getDelta(), 0.05)
        const elapsed = clock.elapsedTime
        const frameScale = delta * 60

        // Le traîneau traverse le ciel à intervalles espacés, derrière le sapin.
        // Le passage dure 11 secondes puis laisse le décor respirer 35 secondes.
        const sleighElapsed = Math.max(0, elapsed - 4.5)
        const sleighCycle = 46
        const sleighPhase = sleighElapsed % sleighCycle
        const sleighDuration = 11
        const sleighActive = sleighElapsed > 0 && sleighPhase < sleighDuration
        santaSleigh.visible = sleighActive
        if (sleighActive) {
          const progress = THREE.MathUtils.clamp(sleighPhase / sleighDuration, 0, 1)
          const easedProgress = progress * progress * (3 - 2 * progress)
          const flightHalfWidth = Math.max(4.8, camera.aspect * 20.2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + 2.5)
          santaSleigh.position.x = -flightHalfWidth + easedProgress * flightHalfWidth * 2
          santaSleigh.position.y = santaSleigh.userData.baseY + Math.sin(progress * Math.PI * 2.2) * 0.28
          santaSleigh.rotation.z = Math.sin(progress * Math.PI * 2.2) * 0.025
          santaSleigh.userData.legRefs.forEach((leg, index) => {
            leg.rotation.z = Math.sin(elapsed * 9.5 + index * 1.35) * 0.16
          })
          santaSleigh.userData.trail.material.opacity = 0.22 + Math.sin(elapsed * 5) * 0.08
        }
        tree.rotation.set(drag.pitch, drag.yaw + Math.sin(elapsed * 0.18) * 0.035, 0)
        star.rotation.z = Math.sin(elapsed * 0.6) * 0.035
        star.rotation.y = Math.sin(elapsed * 0.32) * 0.055
        starField.material.opacity = 0.5 + (0.18 * (0.5 + 0.5 * Math.sin(elapsed * 0.72)))

        // Le Père Noël respire doucement et salue les visiteurs ; lorsqu'un
        // nouveau vœu arrive, son salut devient plus enthousiaste quelques secondes.
        const santaCheering = elapsed < santa.userData.cheerUntil
        santa.position.y = santa.userData.baseY + Math.sin(elapsed * 1.55) * 0.018
        santa.rotation.y = Math.sin(elapsed * 0.52) * 0.045
        santa.userData.waveArm.rotation.z = santaCheering
          ? -0.28 + Math.sin(elapsed * 8.5) * 0.34
          : -0.12 + Math.sin(elapsed * 2.25) * 0.11
        santa.scale.setScalar(santa.userData.layoutScale * (santaCheering ? 1.025 : 1) + Math.sin(elapsed * 2.1) * 0.004)

        // Le bonhomme de neige oscille légèrement et incline la tête avec douceur.
        const snowmanCheering = elapsed < snowman.userData.cheerUntil
        snowman.position.y = snowman.userData.baseY + Math.sin(elapsed * 1.25 + 0.9) * 0.014
        snowman.userData.head.rotation.z = Math.sin(elapsed * 1.05) * 0.045 + (snowmanCheering ? Math.sin(elapsed * 5) * 0.07 : 0)
        snowman.userData.arms[0].rotation.z = Math.sin(elapsed * 1.6) * 0.035
        snowman.userData.arms[1].rotation.z = Math.sin(elapsed * 1.6 + 1.2) * 0.035
        snowman.scale.setScalar(snowman.userData.layoutScale * (snowmanCheering ? 1.018 : 1))

        // Les cadeaux se débloquent par paliers, puis s'ouvrent avec une animation douce.
        presentGroups.forEach(present => {
          const phase = elapsed * 1.1 + present.userData.floatPhase
          present.position.y = present.userData.baseY + Math.sin(phase) * 0.018
          present.rotation.y = present.userData.baseRotationY + Math.sin(phase * 0.42) * 0.018
          const unlocked = wishCountRef.current >= present.userData.unlockAt
          present.userData.isUnlocked = unlocked
          const glowPulse = 0.5 + 0.5 * Math.sin(elapsed * 2.2 + present.userData.floatPhase)
          present.userData.unlockGlow.material.opacity = unlocked ? 0.14 + glowPulse * 0.12 : 0.018
          const openingProgress = present.userData.openedAt === null
            ? (present.userData.isOpened ? 1 : 0)
            : THREE.MathUtils.clamp((elapsed - present.userData.openedAt) / 0.82, 0, 1)
          const easedOpening = 1 - Math.pow(1 - openingProgress, 3)
          present.userData.lidPivot.rotation.x = 1.32 * easedOpening
          if (present.userData.isOpened || openingProgress > 0.34) {
            present.userData.rewardObject.visible = true
            present.userData.rewardObject.position.y = 0.13 + easedOpening * 0.34 + Math.sin(elapsed * 2.7 + present.userData.floatPhase) * 0.025
            present.userData.rewardObject.rotation.y = elapsed * 0.72
            present.userData.rewardObject.scale.setScalar(0.35 + easedOpening * 0.65)
            present.userData.rewardGlow.material.opacity = Math.max(0, easedOpening * 0.48)
          }
          if (openingProgress >= 1) present.userData.openedAt = null
        })

        // La fumée des cheminées monte lentement et se dissipe sans attirer
        // davantage l'attention que le sapin au premier plan.
        village.smokePlumes.forEach((smoke, plumeIndex) => {
          const positions = smoke.geometry.attributes.position.array
          smoke.userData.phases.forEach((phase, index) => {
            const progress = (phase + elapsed * 0.12 + plumeIndex * 0.17) % 1
            positions[index * 3] = Math.sin(elapsed * 0.48 + index * 0.82 + plumeIndex) * (0.035 + progress * 0.11)
            positions[index * 3 + 1] = progress * 0.92
            positions[index * 3 + 2] = Math.cos(elapsed * 0.42 + index * 0.7) * 0.025
          })
          smoke.geometry.attributes.position.needsUpdate = true
          smoke.material.opacity = 0.11 + (0.04 * (0.5 + 0.5 * Math.sin(elapsed * 0.7 + plumeIndex)))
        })
        village.lanternLights.forEach(light => {
          light.intensity = light.userData.baseIntensity * (0.9 + 0.1 * Math.sin(elapsed * 2.4 + light.userData.phase))
        })
        village.windowLights.forEach(light => {
          light.intensity = light.userData.baseIntensity * (0.96 + 0.04 * Math.sin(elapsed * 1.2 + light.userData.phase))
        })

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
      if (isNewWish) {
        const cheerEnd = current.clock.getElapsedTime() + 2.8
        current.santa.userData.cheerUntil = cheerEnd
        current.snowman.userData.cheerUntil = cheerEnd
      }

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
              <g className="fallback-village" aria-hidden="true" opacity="0.72">
                <path d="M0 476Q70 444 126 470T250 466T400 470V550H0Z" fill="#c7d6e4" opacity="0.34" />
                <g transform="translate(7 382)">
                  <rect x="0" y="28" width="82" height="70" rx="3" fill="#604638" />
                  <path d="M-7 31 41-7 90 31Z" fill="#29394d" />
                  <path d="M-7 31 41-7 90 31" fill="none" stroke="#e5edf3" strokeWidth="7" strokeLinecap="round" />
                  <rect x="13" y="46" width="20" height="24" rx="2" fill="#ffc96f" stroke="#e6d2ad" strokeWidth="3" />
                  <rect x="49" y="46" width="20" height="24" rx="2" fill="#ffc96f" stroke="#e6d2ad" strokeWidth="3" />
                  <rect x="35" y="70" width="16" height="28" fill="#382d2b" />
                  <rect x="61" y="-4" width="12" height="30" fill="#39485a" />
                  <path d="M67-8q-7-17 4-25m-7 22q-7-12 1-20" fill="none" stroke="#dce4ed" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
                </g>
                <g transform="translate(310 392)">
                  <rect x="0" y="25" width="78" height="66" rx="3" fill="#6e4b37" />
                  <path d="M-7 28 39-8 85 28Z" fill="#2b3d51" />
                  <path d="M-7 28 39-8 85 28" fill="none" stroke="#e8eff4" strokeWidth="7" strokeLinecap="round" />
                  <rect x="12" y="43" width="18" height="22" fill="#ffd080" stroke="#e7d4b4" strokeWidth="3" />
                  <rect x="48" y="43" width="18" height="22" fill="#ffd080" stroke="#e7d4b4" strokeWidth="3" />
                  <rect x="32" y="65" width="15" height="26" fill="#3c302a" />
                </g>
                <g fill="#174d40">
                  <path d="M88 484 112 405 136 484Z"/><path d="M95 455 112 382 129 455Z"/>
                  <path d="M264 480 287 403 310 480Z"/><path d="M270 450 287 383 304 450Z"/>
                  <path d="M370 490 388 430 406 490Z"/><path d="M374 465 388 414 402 465Z"/>
                </g>
                <g fill="#edf3f7" opacity="0.88">
                  <path d="M98 438 112 405 126 438Q112 432 98 438Z"/>
                  <path d="M274 437 287 403 300 437Q287 431 274 437Z"/>
                  <path d="M378 455 388 430 398 455Q388 450 378 455Z"/>
                </g>
                <g fill="#f3c978">
                  <circle cx="18" cy="494" r="5"/><circle cx="384" cy="502" r="5"/>
                </g>
              </g>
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
            <g className="fallback-festive-friends" aria-hidden="true" pointerEvents="none">
              {/* Petit Père Noël stylisé à gauche */}
              <g transform="translate(47 474)">
                <ellipse cx="0" cy="48" rx="24" ry="7" fill="#071326" opacity=".28" />
                <path d="M-18 24Q-25 52-15 70H15Q25 52 18 24Z" fill="#b83d49" stroke="#f0d7b5" strokeWidth="2" />
                <circle cy="8" r="18" fill="#edb78e" />
                <path d="M-17 11Q0 37 17 11L12 28Q0 40-12 28Z" fill="#fff9eb" />
                <circle cx="-6" cy="5" r="2" fill="#28212a" /><circle cx="6" cy="5" r="2" fill="#28212a" />
                <path d="M-17-7Q-12-28 8-22L18-8Z" fill="#b83d49" stroke="#f6eee1" strokeWidth="4" />
                <circle cx="9" cy="-21" r="5" fill="#f6eee1" />
                <path d="M-18 30H18" stroke="#e5c57d" strokeWidth="4" />
                <path d="M18 25Q34 6 31-7" fill="none" stroke="#b83d49" strokeWidth="8" strokeLinecap="round" />
                <circle cx="31" cy="-8" r="6" fill="#edb78e" />
              </g>
              {/* Bonhomme de neige à droite */}
              <g transform="translate(350 486)">
                <ellipse cy="54" rx="23" ry="6" fill="#071326" opacity=".24" />
                <circle cy="34" r="22" fill="#f5f8fb" stroke="#d6e4ee" strokeWidth="1.5" />
                <circle cy="2" r="16" fill="#f5f8fb" stroke="#d6e4ee" strokeWidth="1.5" />
                <path d="M-17-14H17L13-19H-13Z" fill="#202633" /><rect x="-10" y="-34" width="20" height="20" rx="2" fill="#202633" />
                <circle cx="-5" cy="0" r="2" fill="#202633" /><circle cx="5" cy="0" r="2" fill="#202633" />
                <path d="M0 4 12 7 0 10Z" fill="#e58c3b" />
                <path d="M-16 20Q0 28 16 20" fill="none" stroke="#b83d49" strokeWidth="7" />
                <rect x="8" y="22" width="7" height="18" rx="2" fill="#b83d49" />
                <circle cy="30" r="2.5" fill="#313945" /><circle cy="40" r="2.5" fill="#313945" />
              </g>
              {/* Cadeaux accessibles également dans le rendu SVG de secours. */}
              <g className="fallback-gift" pointerEvents="all" role="button" tabIndex="0" aria-label="Ouvrir le premier cadeau si 4 vœux sont accrochés"
                onClick={() => wishes.length >= 4 ? onGiftOpen?.(GIFT_REWARDS[0]) : onGiftLocked?.({ requiredWishes: 4, currentWishes: wishes.length })}
                onKeyDown={event => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), wishes.length >= 4 ? onGiftOpen?.(GIFT_REWARDS[0]) : onGiftLocked?.({ requiredWishes: 4, currentWishes: wishes.length }))}>
                <rect x="94" y="515" width="29" height="22" rx="2" fill="#a73e4d" stroke="#f2d99c" strokeWidth="1.5" />
                <path d="M108 515V537M92 515H125" stroke="#f3d28a" strokeWidth="3" />
              </g>
              <g className="fallback-gift" pointerEvents="all" role="button" tabIndex="0" aria-label="Ouvrir le deuxième cadeau si 8 vœux sont accrochés"
                onClick={() => wishes.length >= 8 ? onGiftOpen?.(GIFT_REWARDS[1]) : onGiftLocked?.({ requiredWishes: 8, currentWishes: wishes.length })}
                onKeyDown={event => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), wishes.length >= 8 ? onGiftOpen?.(GIFT_REWARDS[1]) : onGiftLocked?.({ requiredWishes: 8, currentWishes: wishes.length }))}>
                <rect x="275" y="517" width="28" height="20" rx="2" fill="#286b59" stroke="#f2d99c" strokeWidth="1.5" />
                <path d="M289 517V537M273 517H305" stroke="#f3d28a" strokeWidth="3" />
              </g>
            </g>
          </svg>
        </div>
      ) : (
        <canvas
          className="tree-canvas"
          ref={canvasRef}
          role="img"
          aria-label="Sapin de Noël en 3D avec le Père Noël et un bonhomme de neige. Sélectionnez une boule ou un personnage pour interagir."
        />
      )}
    </div>
  )
}
