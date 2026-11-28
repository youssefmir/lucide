// The 3D avatar: a body drawn as a soft outline, with the organs of each check inside it. An organ
// takes its check's colour once the check is done and glows softly; one with a step to take breathes;
// one still to do stays pale. With every organ lit, the outline turns gold.
// Labels sit in two columns and point at their organ. Tap an organ or a label to open its check.

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { cx } from '../../ui'
import { loadAvatar, type Build } from './avatarAsset'
import { CheckIcon, ZoneIcon } from './icons'
import { ZONES, zoneById, type ZoneId, type ZoneState } from './zones'

const STATE_WORDS: Record<ZoneState, string> = { todo: 'to do', done: 'done', act: 'a step to take' }
const PALE = new THREE.Color('#e4e0d8')
const GOLD = '#d39b00'

const LEFT: ZoneId[] = ['hearing', 'sleep', 'breathing', 'falls']
const RIGHT: ZoneId[] = ['memory', 'vision', 'heart', 'bloodSugar']
const ORGAN_ZONE = new Map<string, ZoneId>(ZONES.flatMap((zone) => zone.organs.map((organ) => [organ, zone.id] as const)))
const LABEL_GAP = 50

/** The organ colour: the zone's hue once done, a pale tint of it before. */
function organColor(zone: ZoneId, state: ZoneState) {
  const hue = new THREE.Color(zoneById(zone).color)
  return state === 'todo' ? hue.lerp(PALE, 0.72) : hue
}

const OUTLINE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`
const OUTLINE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uBase;
  uniform float uRim;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float rim = pow(1.0 - facing, 2.4);
    gl_FragColor = vec4(uColor, uBase + uRim * rim);
  }
`

function groundShadow() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(120,80,40,0.18)')
  gradient.addColorStop(1, 'rgba(120,80,40,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.002
  return mesh
}

export function AvatarBody({
  build,
  states,
  onOpen,
  className,
}: {
  build: Build
  states: Record<ZoneId, ZoneState>
  onOpen: (id: ZoneId) => void
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labels = useRef(new Map<ZoneId, HTMLButtonElement>())
  const lines = useRef(new Map<ZoneId, SVGLineElement>())
  const dots = useRef(new Map<ZoneId, SVGCircleElement>())
  const materials = useRef(new Map<ZoneId, THREE.MeshStandardMaterial[]>())
  const outlineRef = useRef<THREE.ShaderMaterial | null>(null)
  const hovered = useRef<ZoneId | null>(null)
  const statesRef = useRef(states)
  const onOpenRef = useRef(onOpen)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [hover, setHover] = useState<ZoneId | null>(null)
  const allLit = Object.values(states).every((s) => s !== 'todo')

  statesRef.current = states
  onOpenRef.current = onOpen

  // Recolour when the states change, without rebuilding the scene.
  useEffect(() => {
    for (const [zone, list] of materials.current) {
      for (const material of list) material.color.copy(organColor(zone, states[zone]))
    }
    const outline = outlineRef.current
    if (outline) {
      outline.uniforms.uColor.value.set(allLit ? GOLD : '#2b2a28')
      outline.uniforms.uRim.value = allLit ? 0.85 : 0.6
    }
  }, [states, allLit])

  useEffect(() => {
    hovered.current = hover
  }, [hover])

  useEffect(() => {
    const container = box.current
    const canvas = canvasRef.current
    if (!container || !canvas) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    } catch {
      setStatus('failed')
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    const figure = new THREE.Group()
    scene.add(figure)
    scene.add(new THREE.HemisphereLight('#ffffff', '#e8d9c8', 2.3))
    const key = new THREE.DirectionalLight('#fff6ec', 1.7)
    key.position.set(1.5, 3, 2.5)
    scene.add(key)

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const organMeshes: THREE.Mesh[] = []
    const disposables: { dispose: () => void }[] = []
    let anchors: Record<string, [number, number, number]> = {}
    let height = 1.75
    let disposed = false

    loadAvatar(build)
      .then((model) => {
        if (disposed) return
        height = model.height
        anchors = model.anchors
        for (const organ of model.organs) {
          const zone = ORGAN_ZONE.get(organ.name)
          if (!zone) continue
          const material = new THREE.MeshStandardMaterial({
            color: organColor(zone, statesRef.current[zone]),
            emissive: new THREE.Color(zoneById(zone).color),
            emissiveIntensity: 0,
            roughness: 0.45,
          })
          disposables.push(material)
          const list = materials.current.get(zone) ?? []
          list.push(material)
          materials.current.set(zone, list)
          const mesh = new THREE.Mesh(organ.geometry, material)
          mesh.userData.zone = zone
          mesh.renderOrder = 1
          organMeshes.push(mesh)
          figure.add(mesh)
        }
        const lit = Object.values(statesRef.current).every((s) => s !== 'todo')
        const outline = new THREE.ShaderMaterial({
          vertexShader: OUTLINE_VERTEX,
          fragmentShader: OUTLINE_FRAGMENT,
          uniforms: {
            uColor: { value: new THREE.Color(lit ? GOLD : '#2b2a28') },
            uBase: { value: 0.04 },
            uRim: { value: lit ? 0.85 : 0.6 },
          },
          transparent: true,
          depthWrite: false,
        })
        outlineRef.current = outline
        disposables.push(outline)
        const body = new THREE.Mesh(model.body, outline)
        body.renderOrder = 2
        figure.add(body)
        const shadow = groundShadow()
        disposables.push(shadow.geometry, shadow.material as THREE.Material)
        figure.add(shadow)
        resize()
        setStatus('ready')
      })
      .catch(() => !disposed && setStatus('failed'))

    function resize() {
      const { width, height: h } = container!.getBoundingClientRect()
      if (!width || !h) return
      renderer.setSize(width, h, false)
      camera.aspect = width / h
      const visible = height * 1.14
      const distance = visible / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
      camera.position.set(0, height * 0.52, distance / Math.min(1, camera.aspect * 1.6))
      camera.lookAt(0, height * 0.5, 0)
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(container)

    let turn = 0
    let drag: { x: number; turn: number; moved: boolean } | null = null
    const pointer = new THREE.Vector2()
    const raycaster = new THREE.Raycaster()

    function pick(event: PointerEvent): ZoneId | null {
      const rect = canvas!.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(organMeshes, false)[0]
      return (hit?.object.userData.zone as ZoneId | undefined) ?? null
    }
    const onDown = (event: PointerEvent) => {
      drag = { x: event.clientX, turn, moved: false }
      canvas.setPointerCapture(event.pointerId)
    }
    const onMove = (event: PointerEvent) => {
      if (drag) {
        const dx = event.clientX - drag.x
        if (Math.abs(dx) > 4) drag.moved = true
        turn = drag.turn + dx * 0.008
        return
      }
      const zone = pick(event)
      canvas.style.cursor = zone ? 'pointer' : 'grab'
      if (zone !== hovered.current) setHover(zone)
    }
    const onUp = (event: PointerEvent) => {
      const wasDrag = drag?.moved
      drag = null
      if (!wasDrag) {
        const zone = pick(event)
        if (zone) onOpenRef.current(zone)
      }
    }
    const onLeave = () => setHover(null)
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointerleave', onLeave)

    const world = new THREE.Vector3()
    function placeLabels() {
      const { width, height: h } = container!.getBoundingClientRect()
      figure.updateMatrixWorld()
      for (const column of [LEFT, RIGHT]) {
        const placed = column
          .filter((zone) => anchors[zone])
          .map((zone) => {
            world.set(...anchors[zone]).applyMatrix4(figure.matrixWorld).project(camera)
            return { zone, x: (world.x * 0.5 + 0.5) * width, y: (-world.y * 0.5 + 0.5) * h }
          })
          .sort((a, b) => a.y - b.y)
        let last = -Infinity
        for (const item of placed) {
          const y = Math.max(item.y, last + LABEL_GAP)
          last = y
          const label = labels.current.get(item.zone)
          const line = lines.current.get(item.zone)
          const dot = dots.current.get(item.zone)
          if (!label || !line || !dot) continue
          const left = column === LEFT
          const labelX = left ? label.offsetWidth + 4 : width - label.offsetWidth - 4
          label.style.transform = `translate(${left ? 0 : width - label.offsetWidth}px, ${y - label.offsetHeight / 2}px)`
          line.setAttribute('x1', String(labelX))
          line.setAttribute('y1', String(y))
          line.setAttribute('x2', String(item.x))
          line.setAttribute('y2', String(item.y))
          dot.setAttribute('cx', String(item.x))
          dot.setAttribute('cy', String(item.y))
        }
      }
    }

    let frame = 0
    const clock = new THREE.Clock()
    function render() {
      frame = requestAnimationFrame(render)
      const t = clock.getElapsedTime()
      const sway = reduced || drag || hovered.current ? 0 : Math.sin(t * 0.35) * 0.32
      figure.rotation.y += (turn + sway - figure.rotation.y) * 0.08
      // Glow: done organs softly, organs with a step to take breathing, the hovered one brighter.
      const breath = reduced ? 0.3 : 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2.4))
      for (const [zone, list] of materials.current) {
        const state = statesRef.current[zone]
        const glow = zone === hovered.current ? 0.65 : state === 'act' ? breath : state === 'done' ? 0.16 : 0
        for (const material of list) material.emissiveIntensity = glow
      }
      renderer.render(scene, camera)
      placeLabels()
    }
    render()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      for (const item of disposables) item.dispose()
      materials.current.clear()
      outlineRef.current = null
      renderer.dispose()
    }
  }, [build])

  return (
    <div ref={box} className={cx('relative select-none', className)}>
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full touch-pan-y" />
      {status === 'loading' && (
        <p className="absolute inset-0 grid place-items-center text-sm text-muted">Loading your avatar…</p>
      )}
      {status === 'failed' && (
        <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-muted">
          The 3D avatar can't run in this browser. Every check is in the list.
        </p>
      )}
      <svg aria-hidden className={cx('pointer-events-none absolute inset-0 size-full', status !== 'ready' && 'hidden')}>
        {ZONES.map((zone) => {
          const state = states[zone.id]
          const lit = state !== 'todo'
          return (
            <g key={zone.id}>
              <line
                ref={(el) => void (el ? lines.current.set(zone.id, el) : lines.current.delete(zone.id))}
                stroke={lit || hover === zone.id ? zone.color : '#c9c4ba'}
                strokeOpacity={lit ? 0.7 : 1}
                strokeWidth={hover === zone.id ? 1.5 : 1}
              />
              <circle
                ref={(el) => void (el ? dots.current.set(zone.id, el) : dots.current.delete(zone.id))}
                r={lit ? 4.5 : 3.5}
                fill={lit ? zone.color : '#c9c4ba'}
                stroke="#fff"
                strokeWidth={1.5}
              />
            </g>
          )
        })}
      </svg>
      {ZONES.map((zone) => {
        const state = states[zone.id]
        const lit = state !== 'todo'
        return (
          <button
            key={zone.id}
            ref={(el) => void (el ? labels.current.set(zone.id, el) : labels.current.delete(zone.id))}
            type="button"
            onClick={() => onOpen(zone.id)}
            onPointerEnter={() => setHover(zone.id)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(zone.id)}
            onBlur={() => setHover(null)}
            aria-label={`${zone.label}: ${STATE_WORDS[state]}. Open the check.`}
            className={cx(
              'absolute top-0 left-0 flex items-center gap-2 rounded-full border bg-white/95 py-1 pr-3 pl-1 text-sm whitespace-nowrap backdrop-blur transition-[border-color,box-shadow]',
              hover === zone.id ? 'shadow-[0_4px_14px_rgba(26,26,26,0.12)]' : '',
              state === 'act' && 'lucide-breathe',
              status !== 'ready' && 'invisible',
            )}
            style={{ borderColor: hover === zone.id || lit ? zone.color : '#e3e3e3', ['--glow' as string]: `${zone.color}55` }}
          >
            <span
              aria-hidden
              className="grid size-6 place-items-center rounded-full"
              style={{ background: lit ? zone.color : `${zone.color}1f`, color: lit ? '#fff' : zone.color }}
            >
              <ZoneIcon name={zone.icon} className="size-4" />
            </span>
            {zone.label}
            {state === 'done' && <CheckIcon className="size-3.5" />}
            {state === 'act' && <span aria-hidden className="size-1.5 rounded-full" style={{ background: zone.color }} />}
          </button>
        )
      })}
    </div>
  )
}
