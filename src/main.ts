import './style.css'
import { displayLevel, labelIds, matchEntry, type Level, type Entry } from './hemispheres'
import { language, localize, remember, t, type Language, type Key } from './language'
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
  remember(languagePicker.value as Language)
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
function palette(key: string, level: Level, dti: boolean) {
  return [
    [0, 0, 0],
    ...level.regions.map((r) => {
      let hex = colors[(r.id * 7 + Math.floor(r.id / 13) * 3) % colors.length]
      if (key === 'Type1_Level5' && r.id === (dti ? 121 : 83)) hex = 'ffd352'
      if (
        /^(Sulcus|CSF|Ventricle|Subarachnoid|LVL_|IIIandIVventricle)/.test(r.code) ||
        (!dti && key === 'Type1_Level5' && r.id >= 250 && r.id <= 269)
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
  const [mri, atlas, t1Levels, mesh]: [NVImage, NVImage, Record<string, Level>, ArrayBuffer] =
    await Promise.all([
      NVImage.loadFromUrl({ url: './data/eve.nii.gz' }),
      NVImage.loadFromUrl({ url: './data/labels.nii.gz' }),
      fetchData('atlas.json').then((r) => r.json()),
      fetchData('surface.bin').then((r) => r.arrayBuffer()),
    ])
  // prepare.py verifies canonical 1 mm RAS orientation, shape and matching affines.
  let labels: Uint16Array | Uint8Array = atlas.img as Uint16Array
  const dims = Array.from(mri.hdr!.dims.slice(1, 4))
  const strides = [1, dims[0], dims[0] * dims[1]]
  if (!mri.matRAS || !labels || dims.join() !== '181,217,181' || labels.length !== mri.img?.length)
    throw Error('Unexpected atlas geometry')
  const intensity = Uint8ClampedArray.from(mri.img as Float32Array, (x) => (255 * x) / 530)
  type Dataset = {
    levels: Record<string, Level>
    labels: Uint16Array | Uint8Array
    mesh: ArrayBuffer
    fa?: Uint8Array
  }
  const t1: Dataset = { levels: t1Levels, labels, mesh }
  let diffusion: Dataset | undefined
  let levels = t1Levels
  let fa: Uint8Array | undefined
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
  let anchors = new Set<number>()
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
    alpha = alpha || (fa ? 0.24 : 0.62)
    refresh(true)
  }
  let model: ReturnType<typeof surface> | undefined
  const canvas3 = tiles[3].querySelector('canvas')!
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
    rgb = palette(key, source, !!fa)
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
          const channel = index * 3
          const m = fa ? Math.max(fa[channel], fa[channel + 1], fa[channel + 2]) : intensity[index],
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
          const shade = mix * (0.58 + m / 370)
          for (let c = 0; c < 3; c++) {
            const base = fa ? fa[channel + c] : m
            pixels[k++] = edge ? 245 : base * (1 - mix) + rgb[id][c] * shade
          }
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
    function pick(e: PointerEvent) {
      const rect = canvas.getBoundingClientRect()
      const x = Math.floor((e.clientX - rect.left - ox) / scale)
      const y = Math.floor((e.clientY - rect.top - oy) / scale)
      if (x < 0 || y < 0 || x >= width || y >= height) return
      point[u] = flip ? width - x - 1 : x
      point[v] = height - y - 1

      refresh(false)
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      pick(e)
    }
    canvas.onpointermove = (e) => {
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
    const mm = mri.vox2mm(point, mri.matRAS!)
    $('#xyz').innerHTML = Array.from(mm)
      .map((value, i) => '<em>' + 'XYZ'[i] + '</em> ' + Math.round(value))
      .join('  ')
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
    alpha = alpha || (fa ? 0.24 : 0.62)
    refresh()
  }
  $('#cross').onclick = () => {
    cross = !cross
    refresh()
  }
  $('#overlay').onclick = () => {
    overlay = !overlay
    alpha = alpha || (fa ? 0.24 : 0.62)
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
  // Both modalities share the same RAS grid. Keep the cursor and camera, but
  // never reinterpret a T1 selection or an opacity setting as a DTI one.
  const choices = Array.from(document.querySelectorAll<HTMLButtonElement>('#modality button'))
  const notice = $('#load-mode')
  const remember = () => ({ anchors, solo, multi, alpha, overlay, query: search.value })
  const saved = new Map<Dataset, ReturnType<typeof remember>>()
  async function loadDiffusion(): Promise<Dataset> {
    const [color, native, table, buffer] = await Promise.all([
      NVImage.loadFromUrl({ url: './data/JHU_MNI_color_FA_rgb24.nii.gz' }),
      NVImage.loadFromUrl({ url: './data/JHU_MNI_170_native.nii.gz' }),
      fetchData('dti.json').then((r) => r.json() as Promise<Record<string, Level>>),
      fetchData('dti-surface.bin').then((r) => r.arrayBuffer()),
    ])
    for (const image of [color, native]) {
      if (
        !image.hdr ||
        Array.from(image.hdr.dims.slice(1, 4)).join() !== dims.join() ||
        !image.matRAS ||
        !Array.from(image.matRAS).every((v, i) => Math.abs(v - mri.matRAS![i]) < 1e-4)
      )
        throw Error('DTI grid does not match T1')
    }
    if (
      !(color.img instanceof Uint8Array) ||
      color.img.length !== 3 * intensity.length ||
      !(native.img instanceof Uint8Array) ||
      native.img.length !== intensity.length ||
      table.Type1_Level5.regions.length !== 170
    )
      throw Error('Unexpected DTI data format')
    return { fa: color.img, labels: native.img, levels: table, mesh: buffer }
  }
  function displaySource() {
    press(choices[0], !fa)
    press(choices[1], !!fa)
    $('#source').textContent = fa ? 'OpenMAP-D' : 'OpenMAP-T1'
    for (const [selector, term] of [
      ['footer small span:first-child', fa ? 'dtiVersion' : 'version'],
      ['#guide [data-text="types"], #guide [data-text="dtiTypes"]', fa ? 'dtiTypes' : 'types'],
    ] as const) {
      const el = $(selector)
      el.dataset.text = term
      el.textContent = t(term)
    }
    // OpenMAP-D has no published citation in the supplied release.
    $('nav [data-label="paper"]').hidden = !!fa
    $('#cite').hidden = !!fa
    const github = $<HTMLAnchorElement>('nav [aria-label="GitHub"]')
    github.href = fa
      ? 'https://github.com/OishiLab/OpenMAP-D/tree/develop'
      : 'https://github.com/OishiLab/OpenMAP-T1'
    github.querySelector('span')!.textContent = fa ? 'OpenMAP-D' : 'GitHub'
    document.title = 'JHU-MNI Eve Atlas Viewer · ' + $('#source').textContent
  }
  async function switchMode(useDTI: boolean) {
    notice.hidden = true
    if (useDTI === !!fa) return
    if (useDTI && !diffusion) {
      notice.hidden = false
      notice.dataset.text = 'loadingDTI'
      notice.textContent = t('loadingDTI')
      choices.forEach((b) => (b.disabled = true))
      try {
        diffusion = await loadDiffusion()
        notice.hidden = true
      } catch (e) {
        console.error(e)
        notice.dataset.text = 'failedDTI'
        notice.textContent = t('failedDTI')
        return
      } finally {
        choices.forEach((b) => (b.disabled = false))
      }
    }
    const next = useDTI ? diffusion! : t1
    saved.set(fa ? diffusion! : t1, remember())
    const state = saved.get(next)
    model?.setSource(next.mesh, next.labels)
    ;({ fa, labels, levels } = next)
    anchors = state?.anchors ?? new Set<number>()
    multi = state?.multi ?? false
    solo = state?.solo ?? false
    alpha = state?.alpha ?? (fa ? 0.24 : 0.62)
    overlay = state?.overlay ?? true
    search.value = state?.query ?? ''
    displaySource()
    changeLevel()
  }
  choices.forEach((button, i) => {
    button.disabled = false
    button.onclick = () => switchMode(i === 1)
  })
  function reset() {
    linked = false
    anchors.clear()
    solo = false
    multi = false
    $('.big button.icon')?.click()
    search.value = ''
    type = 1
    level = 5
    alpha = fa ? 0.24 : 0.62
    overlay = true
    cross = true
    point = levels.Type1_Level5.regions[fa ? 120 : 82].point!.slice()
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
