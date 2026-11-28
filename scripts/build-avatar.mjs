// Builds the avatar pack (public/avatar/) from Pulsar's human models.
//
//   node scripts/build-avatar.mjs /path/to/Health-Monitoring-Software
//
// Pulsar (github.com/4woken/Health-Monitoring-Software) ships two fitted bodies and their organs.
// We keep only what the avatar needs:
//   - the MakeHuman base body, without its skin texture and without the anatomical pelvic surface
//     Pulsar adds on the male body (so both bodies are smooth, like a mannequin);
//   - eight organs that match Lucide's checks: brain, both eyeballs, heart, both lungs, pancreas
//     and the leg bones.
// Sources and licences: public/avatar/SOURCES.md (MakeHuman CC0; BodyParts3D and HuBMAP CC BY 4.0).
//
// Output per body: <build>.json (offsets in bytes, quantisation, anchors) and <build>.bin.
// Positions are Uint16, quantised over the bounding box; body normals are Int8.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const source = process.argv[2]
if (!source) {
  console.error('Usage: node scripts/build-avatar.mjs /path/to/Health-Monitoring-Software')
  process.exit(1)
}
const human = join(source, 'public', 'human')
const out = join(process.cwd(), 'public', 'avatar')
mkdirSync(out, { recursive: true })

const ORGANS = ['brain', 'right eyeball', 'left eyeball', 'heart', 'right lung', 'left lung', 'pancreas', 'leg bones']

/** Concatenates typed arrays on 4-byte boundaries and records their offsets. */
function packer() {
  const parts = []
  let length = 0
  return {
    add(array) {
      const pad = (4 - (length % 4)) % 4
      if (pad) {
        parts.push(new Uint8Array(pad))
        length += pad
      }
      const offset = length
      parts.push(new Uint8Array(array.buffer, array.byteOffset, array.byteLength))
      length += array.byteLength
      return offset
    },
    bytes() {
      const all = new Uint8Array(length)
      let at = 0
      for (const part of parts) {
        all.set(part, at)
        at += part.byteLength
      }
      return all
    },
  }
}

function quantise(positions) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < positions.length; i += 3)
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], positions[i + a])
      max[a] = Math.max(max[a], positions[i + a])
    }
  const scale = max.map((m, a) => (m - min[a]) / 65535 || 1)
  const packed = new Uint16Array(positions.length)
  for (let i = 0; i < positions.length; i += 3)
    for (let a = 0; a < 3; a++) packed[i + a] = Math.round((positions[i + a] - min[a]) / scale[a])
  return { packed, offset: min, scale }
}

const round = (v) => Math.round(v * 10000) / 10000
const vec = (v) => v.map(round)

for (const build of ['male', 'female']) {
  const pack = packer()

  // The body: the MakeHuman base mesh only.
  const meta = JSON.parse(readFileSync(join(human, `${build}.json`), 'utf8'))
  const raw = readFileSync(join(human, `${build}.bin`))
  const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
  const skin = meta.skin
  const verts = meta.pelvicSurface?.baseVerts ?? skin.verts
  const tris = meta.pelvicSurface?.baseTris ?? skin.tris
  const positions = new Float32Array(buffer, skin.pos, verts * 3)
  const normals = new Float32Array(buffer, skin.nrm, verts * 3)
  const indices = new Uint16Array(buffer, skin.idx, tris * 3).slice()
  for (const i of indices) if (i >= verts) throw new Error(`${build}: base triangle uses a pelvic vertex`)
  const q = quantise(positions)
  const n8 = new Int8Array(normals.length)
  for (let i = 0; i < normals.length; i++) n8[i] = Math.max(-127, Math.min(127, Math.round(normals[i] * 127)))
  const body = {
    verts,
    tris,
    pos: pack.add(q.packed),
    nrm: pack.add(n8),
    idx: pack.add(indices),
    offset: vec(q.offset),
    scale: q.scale,
  }

  // The organs, copied as Pulsar packs them (Uint16 positions over each organ's box).
  const organPack = JSON.parse(readFileSync(join(human, `${build}-organs.json`), 'utf8'))
  const organRaw = readFileSync(join(human, `${build}-organs.bin`))
  const organBuffer = organRaw.buffer.slice(organRaw.byteOffset, organRaw.byteOffset + organRaw.byteLength)
  const organs = []
  for (const name of ORGANS) {
    const mesh = organPack.organs.find((o) => o.name === name)
    if (!mesh) throw new Error(`${build}: no ${name}`)
    const pos = new Uint16Array(organBuffer, mesh.pos, mesh.verts * 3).slice()
    const Index = mesh.wide ? Uint32Array : Uint16Array
    const idx = new Index(organBuffer, mesh.idx, mesh.tris * 3).slice()
    organs.push({
      name,
      verts: mesh.verts,
      tris: mesh.tris,
      wide: !!mesh.wide,
      pos: pack.add(pos),
      idx: pack.add(idx),
      offset: mesh.offset,
      scale: mesh.scale,
      center: vec(mesh.center),
    })
  }

  // Where each check's label sits, from the organ centres (the inner ear as in Pulsar).
  const at = (name, d = [0, 0, 0]) => {
    const c = organs.find((o) => o.name === name).center
    return vec([c[0] + d[0], c[1] + d[1], c[2] + d[2]])
  }
  const lungs = [organs.find((o) => o.name === 'right lung').center, organs.find((o) => o.name === 'left lung').center]
  const anchors = {
    memory: at('brain', [0.0, 0.05, 0.03]),
    sleep: at('brain', [0.03, 0.03, -0.06]),
    hearing: at('brain', [-0.075, -0.05, -0.01]),
    vision: at('left eyeball', [0, 0, 0.02]),
    heart: at('heart', [0, 0, 0.05]),
    breathing: vec([(lungs[0][0] + lungs[1][0]) / 2 - 0.09, (lungs[0][1] + lungs[1][1]) / 2 + 0.03, lungs[0][2] + 0.04]),
    bloodSugar: at('pancreas', [0, 0, 0.05]),
    falls: at('leg bones', [0.09, -0.12, 0.04]),
  }

  const manifest = {
    build,
    height: meta.height,
    attribution:
      'Body: MakeHuman Community (CC0). Organs: BodyParts3D, © The Database Center for Life Science, and HuBMAP Human Reference Atlas (CC BY 4.0). Prepared by Pulsar.',
    body,
    organs,
    anchors,
  }
  const bytes = pack.bytes()
  writeFileSync(join(out, `${build}.bin`), bytes)
  writeFileSync(join(out, `${build}.json`), JSON.stringify(manifest, null, 1) + '\n')
  console.log(`${build}: ${(bytes.byteLength / 1024).toFixed(0)} KB, body ${verts} verts, ${organs.length} organs`)
}
