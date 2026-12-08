import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const palette = {
  metal: 0x58676a,
  housing: 0xc8d7d2,
  glass: 0x253e42,
  idle: 0x899c9b,
  active: 0x209974,
  warn: 0xe6a53c,
}
function box(parent, size, position, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshStandardMaterial({ color, roughness: 0.62 }),
  )
  mesh.position.set(...position)
  parent.add(mesh)
  return mesh
}

export function createScene(host, onSelect) {
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  host.append(renderer.domElement)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xe6eeea)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x879f94, 2.4))
  const sun = new THREE.DirectionalLight(0xfff5e2, 2.6)
  sun.position.set(-3, 10, 6)
  scene.add(sun)
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.maxPolarAngle = Math.PI * 0.48
  controls.minDistance = 6
  controls.maxDistance = 38
  const draw = () => renderer.render(scene, camera)
  function reset() {
    camera.position
      .set(8, 10, 13)
      .multiplyScalar(Math.max(1, 1.45 / camera.aspect))
    controls.target.set(0, 0.45, 0)
    controls.update()
    draw()
  }
  controls.addEventListener('change', draw)
  box(scene, [12, 0.22, 6.2], [0, -0.14, 0], 0xbac7c0)
  const grid = new THREE.GridHelper(12, 24, 0xa8bcb3, 0xc9d5ce)
  grid.scale.z = 0.52
  scene.add(grid)
  for (const z of [-0.68, 0.68])
    box(scene, [4.7, 0.1, 0.08], [0, 0.85, z], palette.metal)
  for (let x = -2.1; x < 2.2; x += 0.32)
    box(scene, [0.17, 0.1, 1.35], [x, 0.82, 0], 0x88979a)
  for (const x of [-1.7, 1.7])
    box(scene, [0.18, 0.8, 1.3], [x, 0.4, 0], palette.metal)
  const machines = new Map()
  function model(m) {
    const g = new THREE.Group()
    scene.add(g)
    const frame = box(g, [3.05, 0.11, 2.65], [0, 0.07, 0], palette.metal)
    box(g, [2.5, 0.66, 2.06], [0, 0.46, 0], palette.metal)
    if (m.id === 'MC-01') {
      box(g, [2.45, 1.65, 1.92], [0, 1.58, 0], palette.housing)
      box(g, [1.45, 0.96, 0.07], [-0.2, 1.64, 0.99], palette.glass)
      box(g, [0.36, 0.46, 0.13], [0.87, 1.62, 1.06], palette.active)
    } else {
      box(g, [2.6, 0.12, 2.08], [0, 0.84, 0], palette.housing)
      for (const x of [-0.96, 0.96])
        box(g, [0.15, 1.54, 0.2], [x, 1.59, -0.32], palette.metal)
      box(g, [2.12, 0.22, 0.35], [0, 2.32, -0.32], palette.housing)
      box(g, [0.38, 0.51, 0.34], [0, 1.98, -0.32], palette.glass)
      box(g, [0.9, 0.28, 0.72], [0, 1.03, 0.1], 0xb8864e)
    }
    const lamp = box(g, [0.2, 0.35, 0.2], [1.03, 2.56, -0.55], palette.idle)
    g.traverse((obj) => {
      obj.userData.machineId = m.id
    })
    return { group: g, frame, lamp }
  }
  const ray = new THREE.Raycaster()
  let down
  renderer.domElement.addEventListener('pointerdown', (e) => {
    down = [e.clientX, e.clientY]
  })
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4)
      return
    const r = renderer.domElement.getBoundingClientRect()
    ray.setFromCamera(
      new THREE.Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      camera,
    )
    const hit = ray.intersectObjects(
      [...machines.values()].map((m) => m.group),
      true,
    )[0]
    if (hit) onSelect(hit.object.userData.machineId)
  })
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host
    camera.aspect = w / Math.max(h, 1)
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    reset()
  }).observe(host)
  reset()
  return {
    reset,
    update(data, selected) {
      for (const m of data) {
        if (!machines.has(m.id)) machines.set(m.id, model(m))
        const { group, frame, lamp } = machines.get(m.id)
        group.position.set(m.xCoord, 0, m.zCoord)
        lamp.material.color.setHex(
          m.warning
            ? palette.warn
            : m.status === 'RUNNING'
              ? palette.active
              : palette.idle,
        )
        frame.material.color.setHex(
          m.id === selected ? 0x1c745e : palette.metal,
        )
      }
      draw()
    },
  }
}
