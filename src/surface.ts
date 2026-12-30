import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import type { Region } from './main'

export function surface(
  canvas: HTMLCanvasElement,
  data: ArrayBuffer,
  labels: Uint16Array,
  dims: number[],
  select: (index: number) => void,
) {
  const [n, f] = new Uint32Array(data, 0, 2)
  const positions = new Float32Array(data, 8, n * 3)
  const shading = new Float32Array(data, 8 + n * 12, n)
  const voxels = new Uint32Array(data, 8 + n * 16, n)
  const faces = new Uint32Array(data, 8 + n * 20, f * 3)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  const colors = new T.BufferAttribute(new Float32Array(n * 3), 3)
  geometry.setAttribute('color', colors)
  geometry.setIndex(new T.BufferAttribute(faces, 1))
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.center()
  const brain = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85 }),
  )
  const scene = new T.Scene()
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 1800)
  camera.up.set(0, 0, 1)
  camera.position.set(-390, 145, 154)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = 0.55
  controls.maxZoom = 5
  controls.rotateSpeed = 0.75
  const lamp = new T.DirectionalLight(0xfff7ef, 2.35)
  lamp.position.set(-3, 5, 4)
  camera.add(lamp)
  scene.add(camera, brain, new T.HemisphereLight(0xffffff, 0xc5d4ff, 1.75))
  const group = new T.Group()
  scene.add(group)
  const parts = new Map<Region, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>()
  const draw = () => renderer.render(scene, camera)
  controls.addEventListener('change', draw)
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const s = Math.max(109 / w, 86 / h)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    Object.assign(camera, { left: -w * s, right: w * s, top: h * s, bottom: -h * s })
    camera.updateProjectionMatrix()
    draw()
  }
  new ResizeObserver(resize).observe(canvas)
  const ray = new T.Raycaster()
  let start = [0, 0]
  canvas.addEventListener('pointerdown', (e) => (start = [e.clientX, e.clientY]))
  // The voxel under a screen position, on the exterior or on an isolated mesh.
  function hit(clientX: number, clientY: number): { index: number; region?: Region } | undefined {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2((2 * (clientX - r.left)) / r.width - 1, 1 - (2 * (clientY - r.top)) / r.height),
      camera,
    )
    // Ray casting ignores visibility, so choose what is on screen.
    const found = ray.intersectObjects(brain.visible ? [brain] : group.children)[0]
    if (!found?.face) return
    if (!brain.visible) {
      const [region, part] = [...parts].find(([, part]) => part === found.object)!
      // Isolated meshes are in voxel coordinates. Step half a voxel inside the surface.
      const [x, y, z] = part
        .worldToLocal(found.point.clone())
        .addScaledVector(ray.ray.direction, 0.5)
        .toArray()
        .map(Math.round)
      return { index: x + dims[0] * (y + dims[1] * z), region }
    }
    const { a, b, c } = found.face
    const dist = (i: number) =>
      new T.Vector3().fromBufferAttribute(geometry.attributes.position, i).distanceToSquared(found.point)
    return { index: voxels[[a, b, c].sort((i, j) => dist(i) - dist(j))[0]] }
  }
  canvas.addEventListener('click', (e) => {
    if (!brain.visible || Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 4) return
    const found = hit(e.clientX, e.clientY)
    if (found) select(found.index)
  })
  // The exterior cannot represent deep labels or CSF. Contour the selected
  // mask on its native grid in an isolated coordinate frame, only on demand.
  function isolate(region: Region, lut: number[], color: T.Color) {
    const bounds = region.bounds!
    const [w, h] = dims
    const [x0, y0, z0] = bounds.map((b) => b[0])
    const [nx, ny, nz] = bounds.map((b) => b[1] - b[0])
    const size = Math.max(nx, ny, nz) + 4
    const material = new T.MeshStandardMaterial({ color, side: T.DoubleSide })
    const maxFaces = Math.min(850000, Math.max(10000, nx * ny * nz * 5))
    const mesh = new MarchingCubes(size, material, false, false, maxFaces)
    mesh.isolation = 0.5
    for (let z = 0; z < nz; z++)
      for (let y = 0; y < ny; y++) {
        const base = x0 + w * (y0 + y + h * (z0 + z))
        for (let x = 0; x < nx; x++)
          if (lut[labels[base + x]] === region.id) mesh.setCell(x + 2, y + 2, z + 2, 1)
      }
    mesh.update()
    // Keep only used vertices and indices, not the cubic field or spare buffers.
    const geo = new T.BufferGeometry()
    const index = mesh.geometry.index!.array.slice(0, mesh.geometry.drawRange.count)
    let vertices = 0
    for (const i of index) vertices = Math.max(vertices, i + 1)
    geo.setIndex(new T.BufferAttribute(index, 1))
    for (const attr of ['position', 'normal']) {
      geo.setAttribute(
        attr,
        new T.BufferAttribute(mesh.geometry.getAttribute(attr).array.slice(0, vertices * 3), 3),
      )
    }
    mesh.geometry.dispose()
    // Invert the marching-cubes grid normalization and the two-voxel padding.
    geo.scale(size / 2, size / 2, size / 2)
    geo.translate(x0 + size / 2 - 2, y0 + size / 2 - 2, z0 + size / 2 - 2)
    geo.computeBoundingBox()
    return new T.Mesh(geo, material)
  }
  let last = ''
  function update(
    lut: number[],
    palette: number[][],
    regions: Region[],
    solo: boolean,
    alpha: number,
    key: string,
  ) {
    const ids = new Set(regions.map((r) => r.id))
    const tag = key + '-' + [...ids].join(',') + '-' + solo + '-' + (solo ? 1 : alpha)
    if (last === tag) return
    last = tag
    for (const [region, part] of parts) {
      if (solo && regions.includes(region)) continue
      group.remove(part)
      part.geometry.dispose()
      part.material.dispose()
      parts.delete(region)
    }
    brain.visible = !solo
    if (solo && !regions.length) {
      draw()
      return
    }
    const rgb = palette.map(([r, g, b]) => new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace))
    if (solo) {
      const bounds = new T.Box3()
      for (const region of regions) {
        if (!parts.has(region)) {
          const part = isolate(region, lut, rgb[region.id])
          parts.set(region, part)
          group.add(part)
        }
        const part = parts.get(region)!
        part.material.color.copy(rgb[region.id])
        bounds.union(part.geometry.boundingBox!)
      }
      // Center and scale once for the entire group so distances remain anatomical.
      const scale = 144 / Math.max(1, bounds.getSize(new T.Vector3()).length())
      group.scale.setScalar(scale)
      bounds.getCenter(group.position).multiplyScalar(-scale)
    } else {
      const gray = new T.Color(0xaeb7c7)
      const tinted = rgb.map((col, i) =>
        gray.clone().lerp(col, alpha === 0 ? 0 : ids.has(i) ? 1 : Math.pow(alpha, 0.34)),
      )
      for (let i = 0; i < n; i++) {
        const c = tinted[lut[labels[voxels[i]]]]
        const s = shading[i]
        colors.setXYZ(i, c.r * s, c.g * s, c.b * s)
      }
      colors.needsUpdate = true
    }
    draw()
  }
  resize()
  return {
    hit,
    update,
    reset() {
      controls.reset()
      draw()
    },
  }
}
