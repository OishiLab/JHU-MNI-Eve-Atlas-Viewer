import './style.css'
import { displayLevel, labelIds, matchEntry, type Level, type Entry } from './hemispheres'
import { language, localize, t, type Language, type Key } from './language'
import { regionName } from './regions'
import { NVImage } from '@niivue/niivue'
import {
  createElement,
  CircleHelp,
  BookOpen,
  ArrowUpRight,
  Quote,
  Eye,
  EyeOff,
  Crosshair,
  RotateCcw,
  Axis3d,
  Mouse,
  LocateFixed,
  Focus,
  Box,
  ListChecks,
  FoldHorizontal,
  Search,
  Layers,
  X,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
} from 'lucide'
import { surface } from './surface'

export type Region = {
  id: number
  code: string
  name: string
  point: number[] | null
  bounds: number[][] | null
}
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!
const languagePicker = $<HTMLSelectElement>('#language')
languagePicker.value = language
localize(language)
let renderLanguage: (() => void) | undefined
languagePicker.onchange = () => {
  localize(languagePicker.value as Language)
  tiles.forEach(updateTileLabel)
  renderLanguage?.()
}
const icons = {
  help: CircleHelp,
  paper: BookOpen,
  up: ArrowUpRight,
  quote: Quote,
  eye: Eye,
  cross: Crosshair,
  reset: RotateCcw,
  axis: Axis3d,
  mouse: Mouse,
  pin: LocateFixed,
  focus: Focus,
  box: Box,
  checks: ListChecks,
  fold: FoldHorizontal,
  search: Search,
  layers: Layers,
  close: X,
}
document
  .querySelectorAll<HTMLElement>('[data-icon]')
  .forEach((i) => i.replaceWith(createElement(icons[i.dataset.icon as keyof typeof icons])))
for (const [button, id] of [
  ['help', 'guide'],
  ['cite', 'citation'],
]) {
  const dialog = $<HTMLDialogElement>('#' + id)
  $('#' + button).onclick = () => dialog.showModal()
  dialog.querySelector('button.close')!.addEventListener('click', () => dialog.close())
  dialog.onclick = (e) => {
    if (e.target !== dialog) return
    const b = dialog.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close()
  }
}
const colors = [
  '58adfa',
  'f79a62',
  'a48afa',
  '51d8b4',
  'f47e95',
  'ffcf65',
  '55d0ef',
  'c58af2',
  '85d477',
  'ff977b',
  '7998ff',
  'e987cf',
  '43c7c4',
  'e9ae69',
  'a6d860',
  '8288ed',
  'f28aab',
  '66bfe5',
  'cc96ed',
  '74dac4',
  'ebb854',
  '70a5fe',
  'fb8a73',
]
function palette(key: string, level: Level) {
  return [
    [0, 0, 0],
    ...level.regions.map((r) => {
      let hex = colors[(r.id * 7 + Math.floor(r.id / 13) * 3) % colors.length]
      if (key === 'Type1_Level5' && r.id === 83) hex = 'ffd352'
      if (
        /^(Sulcus|CSF|Ventricle|Subarachnoid)/.test(r.code) ||
        (key === 'Type1_Level5' && r.id >= 250 && r.id <= 269)
      )
        hex = ['7081ac', '769bcc', '8e94cf', '7f87bd'][r.id % 4]
      return hex.match(/../g)!.map((x) => parseInt(x, 16))
    }),
  ]
}
async function fetchData(file: string) {
  const res = await fetch('./data/' + file)
  if (!res.ok || res.headers.get('content-type')?.includes('text/html')) throw Error('Missing ' + file)
  return res
}
const planes: { name: Key; dot: string; axes: number[]; orient: string }[] = [
  { name: 'axial', dot: '#669cff', axes: [0, 1, 2], orient: 'APRL' },
  { name: 'coronal', dot: '#51d9b3', axes: [0, 2, 1], orient: 'SIRL' },
  { name: 'sagittal', dot: '#f8b46e', axes: [1, 2, 0], orient: 'SIAP' },
  { name: 'surface', dot: '#b393ff', axes: [], orient: '' },
]
const views = $('#views')
function updateTileLabel(tile: HTMLElement, i: number) {
  const name = t(planes[i].name)
  tile.querySelector('strong')!.textContent = name
  tile.querySelector('canvas')?.setAttribute('aria-label', name)
  const bar = tile.querySelector('.slice-controls')
  if (bar) {
    bar.querySelector('input')!.setAttribute('aria-label', name + ' · ' + t('sliceNumber'))
    bar.querySelector('button:first-child')!.setAttribute('aria-label', name + ' · ' + t('previousSlice'))
    bar.querySelector('button:last-child')!.setAttribute('aria-label', name + ' · ' + t('nextSlice'))
  }
  const expand = tile.querySelector<HTMLButtonElement>('button.icon')!
  expand.title = tile.classList.contains('big') ? t('restore') : t('expand') + ' ' + name
  expand.setAttribute('aria-label', expand.title)
}
const tiles = planes.map(({ dot, orient }, i) => {
  const tile = document.createElement('div')
  tile.className = 'tile'
  tile.style.setProperty('--dot', dot)
  tile.innerHTML =
    '<canvas tabindex="0"></canvas><strong></strong><span class="slice"></span><button class="icon"></button>'
  ;[...orient].forEach((letter, i) => {
    const label = document.createElement('span')
    label.className = 'orient ' + ['top', 'bottom', 'left', 'right'][i]
    label.textContent = letter
    tile.append(label)
  })
  const expand = tile.querySelector<HTMLButtonElement>('button.icon')!
  function zoom(big: boolean) {
    views.classList.toggle('expanded', big)
    tile.classList.toggle('big', big)
    expand.replaceChildren(createElement(big ? Minimize2 : Maximize2))
    updateTileLabel(tile, i)
  }
  zoom(false)
  expand.onclick = () => zoom(!tile.classList.contains('big'))
  views.append(tile)
  return tile
})
const search = $<HTMLInputElement>('#query'),
  list = $('#list'),
  slider = $<HTMLInputElement>('#alpha')
function press(el: HTMLElement, active: boolean) {
  el.setAttribute('aria-pressed', String(active))
}
function swatch(color: number[]) {
  const el = document.createElement('span')
  el.className = 'swatch'
  el.style.setProperty('--color', 'rgb(' + color.join(',') + ')')
  return el
}
async function start() {
  const [mri, atlas, levels, mesh]: [NVImage, NVImage, Record<string, Level>, ArrayBuffer] =
    await Promise.all([
      NVImage.loadFromUrl({ url: './data/eve.nii.gz' }),
      NVImage.loadFromUrl({ url: './data/labels.nii.gz' }),
      fetchData('atlas.json').then((r) => r.json()),
      fetchData('surface.bin').then((r) => r.arrayBuffer()),
    ])
  // prepare.py verifies canonical 1 mm RAS orientation, shape and matching affines.
  const labels = atlas.img as Uint16Array
  const dims = Array.from(mri.hdr!.dims.slice(1, 4))
  const strides = [1, dims[0], dims[0] * dims[1]]
  if (!mri.matRAS || !labels || dims.join() !== '181,217,181' || labels.length !== mri.img?.length)
    throw Error('Unexpected atlas geometry')
  const intensity = Uint8ClampedArray.from(mri.img as Float32Array, (x) => (255 * x) / 530)
  let type = 1,
    level = 5,
    key = '',
    current: ReturnType<typeof displayLevel>,
    rgb: number[][],
    point: number[] = [],
    region: Entry | undefined
  let alpha = 0.62,
    overlay = true,
    cross = true
  // Keep the original voxel anchors even if a coarser level merges several labels.
  const offsetOf = (voxel: number[]) => voxel.reduce((sum, x, i) => sum + x * strides[i], 0)
  const idAt = (offset: number) => current.lut[labels[offset]]
  const anchors = new Set<number>()
  let linked = false,
    multi = false,
    solo = false
  let activeIds = new Set<number>()
  let selectionTag = ''
  function removeRegion(id: number) {
    for (const anchor of anchors) if (idAt(anchor) === id) anchors.delete(anchor)
    refresh()
  }
  const queryText = () => search.value.trim().toLowerCase().replace(/^#/, '')
  function centerPoint(r: Entry, target?: Region) {
    // Prefer the side explicitly searched for, then the current side.
    const currentId = levels[key].lut[labels[offsetOf(point)]]
    const member = r.members.find((m) => m.id === currentId)
    return (target?.point ?? member?.point ?? r.members.find((m) => m.point)!.point!).slice()
  }
  function chooseRegion(r: Entry) {
    if (multi && activeIds.has(r.id)) return removeRegion(r.id)
    const target = centerPoint(r, matchEntry(r, queryText()).target)
    if (!multi) {
      point = target
      anchors.clear()
    }
    if (multi || solo) anchors.add(offsetOf(target))
    overlay = true
    alpha = alpha || 0.62
    refresh(true)
  }
  let model: ReturnType<typeof surface> | undefined
  const canvas3 = tiles[3].querySelector('canvas')!
  // While the mouse is over a label, the status bar reports that spot instead of the crosshairs.
  type Probe = { voxel: number[]; id: number }
  let probe: (() => Probe | undefined) | undefined
  function readout() {
    const hit = probe?.()
    // Isolate hides the other labels, so they do not report either.
    const entry = hit && (!solo || activeIds.has(hit.id)) ? current.entries.get(hit.id) : undefined
    const mm = mri.vox2mm(entry ? hit!.voxel : point, mri.matRAS!)
    $('#xyz').innerHTML = Array.from(mm)
      .map((value, i) => '<em>' + 'XYZ'[i] + '</em> ' + Math.round(value))
      .join('  ')
    $('#hover').hidden = !entry
    if (!entry) return
    $('#hover .swatch').style.setProperty('--color', 'rgb(' + rgb[entry.id].join(',') + ')')
    $('#hover-label').textContent = t('label') + ' ' + labelIds(entry)
  }
  function leave() {
    probe = undefined
    readout()
  }
  try {
    model = surface(canvas3, mesh, labels, dims, (index) => {
      if (solo) return
      if (multi) {
        const id = idAt(index)
        if (!id) return
        if (activeIds.has(id)) return removeRegion(id)
        anchors.add(index)
      } else {
        point = strides.map((s, i) => Math.floor(index / s) % dims[i])
      }
      refresh(true)
    })
  } catch (e) {
    console.error(e)
    canvas3.replaceWith(
      Object.assign(document.createElement('p'), {
        textContent: t('fallback'),
        className: 'fallback',
      }),
    )
  }
  if (!model) $('.fallback').dataset.text = 'fallback'
  function probeSurface(x: number, y: number) {
    const hit = model!.hit(x, y)
    if (!hit) return
    const voxel = strides.map((s, i) => Math.floor(hit.index / s) % dims[i])
    // An isolated mesh already knows its region. The exterior takes it from the voxel.
    const id = hit.region
      ? [...current.entries.values()].find((r) => r.members.some((m) => m.id === hit.region!.id))!.id
      : idAt(hit.index)
    return { voxel, id }
  }
  if (model) {
    // Ray casting the mesh is costly enough to limit to once per frame.
    let frame = 0
    canvas3.addEventListener('pointermove', (e) => {
      // No readout while a finger or a held button is rotating the model.
      if (e.pointerType === 'touch' || e.buttons) return leave()
      const { clientX, clientY } = e
      probe = () => probeSurface(clientX, clientY)
      frame ||= requestAnimationFrame(() => {
        frame = 0
        readout()
      })
    })
    canvas3.addEventListener('pointerleave', leave)
  }
  const rows = new Map<number, HTMLButtonElement>()
  function filter() {
    const q = queryText()
    let count = 0
    for (const r of current.entries.values()) {
      const { match, rank } = matchEntry(r, q)
      rows.get(r.id)!.style.order = String(rank)
      rows.get(r.id)!.hidden = !match
      if (match) count++
    }
    $('#count').textContent = String(count)
    const msg = list.querySelector('p')!
    msg.hidden = count > 0
    list.scrollTop = 0
  }
  function changeLevel() {
    key = 'Type' + type + '_Level' + level
    const source = levels[key]
    current = displayLevel(source, linked)
    rgb = palette(key, source)
    for (const entry of current.entries.values()) {
      for (const m of entry.members) rgb[m.id] = rgb[entry.id]
    }
    press($('#bilateral'), linked)

    for (const [id, num] of [
      ['types', type],
      ['levels', level],
    ] as const) {
      document.querySelectorAll<HTMLButtonElement>('#' + id + ' button').forEach((b, i) => {
        press(b, i + 1 === num)
        b.onclick = () => {
          if (id === 'types') type = i + 1
          else level = i + 1
          changeLevel()
        }
      })
    }
    selectionTag = ''
    rows.clear()
    list.replaceChildren()
    for (const r of current.entries.values()) {
      const row = document.createElement('button')
      row.className = 'row'
      row.disabled = !r.members.some((m) => m.point)
      row.title = r.members
        .map(
          (m) =>
            m.name + ' · ' + m.code + ' · ' + t('label') + ' ' + m.id + (m.point ? '' : ' · ' + t('absent')),
        )
        .join('\n')
      const id = document.createElement('small')
      id.textContent = labelIds(r, true)
      row.append(swatch(rgb[r.id]), document.createTextNode(regionName(r.name, language)), id)
      row.onclick = () => chooseRegion(r)
      list.append(row)
      rows.set(r.id, row)
    }
    list.append(Object.assign(document.createElement('p'), { textContent: t('none') }))
    filter()
    refresh(true)
  }
  const renders = planes.slice(0, 3).map(({ axes: [u, v, w], orient }, i) => {
    const tile = tiles[i],
      canvas = tile.querySelector('canvas')!
    const bar = document.createElement('div')
    bar.className = 'slice-controls'
    const previous = document.createElement('button'),
      next = document.createElement('button')
    previous.append(createElement(Minus))
    next.append(createElement(Plus))
    const range = document.createElement('input')
    range.type = 'range'
    range.min = '1'
    range.max = String(dims[w])
    range.step = '1'
    range.oninput = () => {
      point[w] = range.valueAsNumber - 1
      refresh()
    }
    range.onchange = () => refresh(true)
    previous.onclick = () => step(-1, true)
    next.onclick = () => step(1, true)
    bar.append(previous, range, next)
    tile.append(bar)
    updateTileLabel(tile, i)
    const ctx = canvas.getContext('2d')!
    const raster = document.createElement('canvas')
    const width = (raster.width = dims[u]),
      height = (raster.height = dims[v])
    const rc = raster.getContext('2d')!
    const frame = rc.createImageData(width, height)
    // The source grid is RAS. When the left edge names the positive axis,
    // walk backwards for both rendering and picking (R on the left, or A in sagittal).
    const flip = orient[2] === 'RAS'[u]
    let scale = 1,
      ox = 0,
      oy = 0
    function draw() {
      const cw = canvas.clientWidth,
        ch = canvas.clientHeight
      if (!cw || !ch || !current) return
      const dpr = Math.min(devicePixelRatio, 2)
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr)
        canvas.height = Math.round(ch * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      scale = Math.min((cw - 26) / width, (ch - 14) / height)
      ox = (cw - width * scale) / 2
      oy = (ch - height * scale) / 2
      const lut = current.lut,
        offset = point[w] * strides[w]
      const step = flip ? -strides[u] : strides[u]
      const pixels = frame.data
      for (let y = 0, k = 0; y < height; y++) {
        let index = offset + (height - 1 - y) * strides[v] + (flip ? (width - 1) * strides[u] : 0)
        for (let x = 0; x < width; x++, index += step) {
          const id = lut[labels[index]]
          const m = intensity[index],
            active = activeIds.has(id)
          const a = overlay && id && (!solo || active) ? alpha : 0
          const edge =
            active &&
            a &&
            (lut[labels[index - step]] !== id ||
              lut[labels[index + step]] !== id ||
              lut[labels[index - strides[v]]] !== id ||
              lut[labels[index + strides[v]]] !== id)
          const mix = active && a ? Math.min(1, a * 1.28) : a
          const base = m * (1 - mix)
          const shade = mix * (0.58 + m / 370)
          for (let c = 0; c < 3; c++) pixels[k++] = edge ? 245 : base + rgb[id][c] * shade
          pixels[k++] = 255
        }
      }
      rc.putImageData(frame, 0, 0)
      ctx.clearRect(0, 0, cw, ch)
      ctx.globalCompositeOperation = 'lighten'
      ctx.fillStyle = '#090e18'
      ctx.fillRect(0, 0, cw, ch)
      ctx.drawImage(raster, ox, oy, width * scale, height * scale)
      ctx.globalCompositeOperation = 'source-over'
      if (cross) {
        const x = ox + ((flip ? width - 1 - point[u] : point[u]) + 0.5) * scale
        const y = oy + (height - point[v] - 0.5) * scale
        ctx.beginPath()
        ctx.moveTo(26, y)
        ctx.lineTo(x - 5, y)
        ctx.moveTo(x + 5, y)
        ctx.lineTo(cw - 26, y)
        ctx.moveTo(x, 25)
        ctx.lineTo(x, y - 5)
        ctx.moveTo(x, y + 5)
        ctx.lineTo(x, ch - 25)
        ctx.strokeStyle = '#00102688'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.strokeStyle = '#dceaffd9'
        ctx.lineWidth = 0.85
        ctx.stroke()
      }
      const number = point[w] + 1
      tile.querySelector('.slice')!.textContent = number + ' / ' + dims[w]
      if (range.valueAsNumber !== number) range.valueAsNumber = number
      range.style.setProperty('--progress', (100 * point[w]) / (dims[w] - 1) + '%')
      previous.disabled = number === 1
      next.disabled = number === dims[w]
    }
    function voxelAt(clientX: number, clientY: number) {
      const rect = canvas.getBoundingClientRect()
      const x = Math.floor((clientX - rect.left - ox) / scale)
      const y = Math.floor((clientY - rect.top - oy) / scale)
      if (x < 0 || y < 0 || x >= width || y >= height) return
      const voxel = point.slice()
      voxel[u] = flip ? width - x - 1 : x
      voxel[v] = height - y - 1
      return voxel
    }
    function pick(e: PointerEvent) {
      const voxel = voxelAt(e.clientX, e.clientY)
      if (!voxel) return
      point = voxel
      refresh(false)
    }
    function hover(e: PointerEvent) {
      if (e.pointerType === 'touch') return
      const { clientX, clientY } = e
      // Looked up again on every readout, so scrolling through slices stays current.
      probe = () => {
        const voxel = voxelAt(clientX, clientY)
        return voxel && { voxel, id: idAt(offsetOf(voxel)) }
      }
      readout()
    }
    canvas.onpointerleave = leave
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      pick(e)
    }
    canvas.onpointermove = (e) => {
      hover(e)
      if (canvas.hasPointerCapture(e.pointerId)) pick(e)
    }
    canvas.onpointerup = () => refresh(true)
    function step(dir: number, reveal = false) {
      point[w] = Math.min(dims[w] - 1, Math.max(0, point[w] + dir))
      refresh(reveal)
    }
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        step(Math.sign(e.deltaY))
      },
      { passive: false },
    )
    canvas.onkeydown = (e) => {
      if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        step(e.key === 'ArrowUp' ? 1 : -1)
      }
    }
    new ResizeObserver(draw).observe(canvas)
    return draw
  })
  function renderGroup(regions: Entry[]) {
    const chosen = $('#chosen')
    chosen.hidden = !multi
    $('#clear').hidden = !multi || !regions.length
    $('#properties').hidden = multi
    chosen.replaceChildren()
    press($('#multi'), multi)
    for (const [id, row] of rows) {
      if (multi) press(row, activeIds.has(id))
      else row.removeAttribute('aria-pressed')
    }
    if (!multi) return
    for (const r of regions) {
      const chip = document.createElement('div')
      const jump = document.createElement('button'),
        remove = document.createElement('button')
      const name = regionName(r.name, language)
      jump.title = rows.get(r.id)!.title
      jump.append(swatch(rgb[r.id]), name)
      jump.onclick = () => {
        point = centerPoint(r)
        refresh()
      }
      remove.title = t('remove') + ' · ' + name
      remove.setAttribute('aria-label', remove.title)
      remove.append(createElement(X))
      remove.onclick = () => removeRegion(r.id)
      chip.append(jump, remove)
      chosen.append(chip)
    }
    chosen.scrollTop = chosen.scrollHeight
  }
  function refresh(reveal = false) {
    const ids = multi || solo ? [...anchors].map(idAt) : [idAt(offsetOf(point))]
    activeIds = new Set(ids.filter(Boolean))
    const regions = [...activeIds].map((id) => current.entries.get(id)!)
    const id = ids.at(-1) ?? 0
    region = current.entries.get(id)
    const tag = multi ? 'multi-' + [...activeIds].join(',') : 'single'
    if (selectionTag !== tag) {
      renderGroup(regions)
      selectionTag = tag
    }
    if (multi) {
      $('#current').textContent = regions.length
        ? t(solo ? 'isolated' : 'chosen') + ' · ' + regions.length
        : t('choose')
    } else {
      $('#current').textContent = region ? regionName(region.name, language) : t(solo ? 'choose' : 'outside')
      $('#properties').replaceChildren()
      if (region) {
        $('#current').prepend(swatch(rgb[id]))
        const code = document.createElement('span')
        code.textContent = region.code
        $('#properties').append(code, t('label') + ' ' + labelIds(region))
      } else if (!solo) $('#properties').textContent = t('pick')
    }
    $<HTMLButtonElement>('#center').disabled = !region
    $<HTMLButtonElement>('#isolate').disabled = !solo && !region
    press($('#isolate'), solo)
    $('#isolate span').textContent = t(solo ? 'unpin' : multi ? 'isolateSet' : 'solo')
    $('.eyebrow span').textContent = t(multi ? 'multi' : solo ? 'locked' : 'selected')
    press($('#overlay'), overlay)
    press($('#cross'), cross)
    $('#overlay').replaceChildren(createElement(overlay ? Eye : EyeOff))
    slider.value = String(Math.round(alpha * 100))
    slider.style.setProperty('--alpha', slider.value + '%')
    $('#percent').textContent = overlay ? slider.value + '%' : t('off')
    list.querySelector('[aria-current]')?.removeAttribute('aria-current')
    const row = rows.get(id)
    row?.setAttribute('aria-current', 'true')
    if (reveal && row && !row.hidden) {
      const y = row.getBoundingClientRect().top - list.getBoundingClientRect().top
      if (y < 0 || y + row.offsetHeight > list.clientHeight)
        list.scrollTop += y - list.clientHeight / 2 + row.offsetHeight / 2
    }
    renders.forEach((draw) => draw())
    const meshes = regions.flatMap((r) => r.members.filter((m) => m.point))
    model?.update(levels[key].lut, rgb, meshes, solo, overlay ? alpha : 0, linked ? key + '-paired' : key)
    // After the model update, so a hovered mesh is the one now on screen.
    readout()
  }
  $('#center').onclick = () => {
    if (region) {
      point = centerPoint(region)
      refresh(true)
    }
  }
  $('#bilateral').onclick = () => {
    linked = !linked
    changeLevel()
  }
  $('#multi').onclick = () => {
    multi = !multi
    if (multi) {
      if (!solo && region) anchors.add(offsetOf(point))
    } else {
      const last = [...anchors].at(-1)
      anchors.clear()
      if (solo && last !== undefined) anchors.add(last)
    }
    refresh(true)
  }
  $('#clear').onclick = () => {
    anchors.clear()
    refresh()
  }
  $('#isolate').onclick = () => {
    solo = !solo
    if (!multi) {
      anchors.clear()
      if (solo) anchors.add(offsetOf(point))
    }
    overlay = true
    alpha = alpha || 0.62
    refresh()
  }
  $('#cross').onclick = () => {
    cross = !cross
    refresh()
  }
  $('#overlay').onclick = () => {
    overlay = !overlay
    alpha = alpha || 0.62
    refresh()
  }
  slider.oninput = () => {
    alpha = Number(slider.value) / 100
    overlay = true
    refresh()
  }
  search.oninput = filter
  search.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter') {
      const matches = Array.from(list.querySelectorAll<HTMLButtonElement>('.row:not([hidden]):enabled'))
      matches.sort((a, b) => Number(a.style.order) - Number(b.style.order))[0]?.click()
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      search.value = ''
      filter()
      search.blur()
    }
  }
  function reset() {
    linked = false
    anchors.clear()
    solo = false
    multi = false
    $('.big button.icon')?.click()
    search.value = ''
    type = 1
    level = 5
    alpha = 0.62
    overlay = true
    cross = true
    point = levels.Type1_Level5.regions[82].point!.slice()
    model?.reset()
    changeLevel()
  }
  $('#reset').onclick = reset
  document.addEventListener('keydown', (e) => {
    if (
      e.isComposing ||
      e.target === languagePicker ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target === search ||
      document.querySelector('dialog[open]')
    )
      return
    if (e.key === '/') {
      e.preventDefault()
      search.focus()
      search.select()
    }
    if (e.key === 'Escape') $('.big button.icon')?.click()
    const action = ({ r: 'reset', o: 'overlay', c: 'cross' } as Record<string, string>)[e.key.toLowerCase()]
    if (action) $('#' + action).click()
  })
  renderLanguage = changeLevel
  reset()
  $('#loading').remove()
}
start().catch((e) => {
  console.error(e)
  $('#loading').dataset.text = 'failed'
  $('#loading').textContent = t('failed')
  $('#current').replaceChildren()
})
