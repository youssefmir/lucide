// Loads the avatar pack built by scripts/build-avatar.mjs: a MakeHuman body without its skin, and the
// organs of Lucide's checks. Sources and licences: public/avatar/SOURCES.md.

import * as THREE from 'three'

export type Build = 'male' | 'female'
type Vec3 = [number, number, number]

interface PackedOrgan {
  name: string
  verts: number
  tris: number
  wide: boolean
  pos: number
  idx: number
  offset: Vec3
  scale: Vec3
  center: Vec3
}

interface Manifest {
  build: Build
  height: number
  attribution: string
  body: { verts: number; tris: number; pos: number; nrm: number; idx: number; offset: Vec3; scale: Vec3 }
  organs: PackedOrgan[]
  anchors: Record<string, Vec3>
}

export interface AvatarModel {
  height: number
  attribution: string
  body: THREE.BufferGeometry
  organs: { name: string; geometry: THREE.BufferGeometry; center: Vec3 }[]
  anchors: Record<string, Vec3>
}

function dequantise(buffer: ArrayBuffer, at: number, verts: number, offset: Vec3, scale: Vec3) {
  const packed = new Uint16Array(buffer, at, verts * 3)
  const positions = new Float32Array(packed.length)
  for (let i = 0; i < packed.length; i += 3)
    for (let a = 0; a < 3; a++) positions[i + a] = offset[a] + packed[i + a] * scale[a]
  return positions
}

const cache = new Map<Build, Promise<AvatarModel>>()

export function loadAvatar(build: Build): Promise<AvatarModel> {
  const known = cache.get(build)
  if (known) return known
  const job = (async () => {
    const [manifest, buffer] = await Promise.all([
      fetch(`/avatar/${build}.json`).then((r) => {
        if (!r.ok) throw new Error('Avatar unavailable')
        return r.json() as Promise<Manifest>
      }),
      fetch(`/avatar/${build}.bin`).then((r) => {
        if (!r.ok) throw new Error('Avatar unavailable')
        return r.arrayBuffer()
      }),
    ])
    const b = manifest.body
    const body = new THREE.BufferGeometry()
    body.setAttribute('position', new THREE.BufferAttribute(dequantise(buffer, b.pos, b.verts, b.offset, b.scale), 3))
    body.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buffer, b.nrm, b.verts * 3), 3, true))
    body.setIndex(new THREE.BufferAttribute(new Uint16Array(buffer, b.idx, b.tris * 3), 1))
    const organs = manifest.organs.map((o) => {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(dequantise(buffer, o.pos, o.verts, o.offset, o.scale), 3))
      const Index = o.wide ? Uint32Array : Uint16Array
      geometry.setIndex(new THREE.BufferAttribute(new Index(buffer, o.idx, o.tris * 3), 1))
      geometry.computeVertexNormals()
      return { name: o.name, geometry, center: o.center }
    })
    return { height: manifest.height, attribution: manifest.attribution, body, organs, anchors: manifest.anchors }
  })()
  job.catch(() => cache.delete(build))
  cache.set(build, job)
  return job
}
