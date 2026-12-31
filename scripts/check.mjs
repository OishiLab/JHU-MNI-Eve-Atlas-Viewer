import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 220))
  })
  await page.goto(process.env.URL || 'http://127.0.0.1:5173/')
  await page.waitForFunction(
    () =>
      !document.querySelector('#loading') ||
      document.querySelector('#loading')?.textContent.includes('could not'),
    null,
    { timeout: 30000 },
  )
  console.log(await page.locator('#current').innerText(), await page.locator('#xyz').innerText())
  const snap = async (name) => {
    await page.waitForTimeout(420)
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
  }
  await snap('preview')
  const modes = page.locator('#modality button')
  const xyz = page.locator('#xyz')
  const originalXYZ = await xyz.innerText()
  await modes.last().click()
  await page.waitForFunction(
    () =>
      document.querySelector('#source').textContent === 'OpenMAP-D' ||
      document.querySelector('#load-mode').dataset.text === 'failedDTI',
    null,
    { timeout: 60000 },
  )
  assert.equal(await page.locator('#source').innerText(), 'OpenMAP-D')
  assert.equal(await xyz.innerText(), originalXYZ)
  assert.equal(await page.locator('#current').innerText(), 'Left thalamus')
  assert.match(await page.locator('#properties').innerText(), /121/)
  const panel = await page.locator('canvas').first().boundingBox()
  const scale = Math.min((panel.width - 26) / 181, (panel.height - 14) / 217)
  const targetX = panel.x + panel.width / 2 - 9 * scale,
    targetY = panel.y + panel.height / 2 + 3 * scale
  await page.mouse.move(targetX, targetY)
  assert.equal(await xyz.innerText(), originalXYZ)
  await snap('dti')
  await page.mouse.click(targetX, targetY)
  assert.match(await page.locator('#properties').innerText(), /122/)
  await modes.first().click()
  assert.match(await page.locator('#properties').innerText(), /84/)
  await modes.last().click()
  await page.locator('canvas').last().click()
  assert.notEqual(await page.locator('#current').innerText(), 'Outside atlas')
  await page.click('#reset')
  await page.click('#overlay')
  await page.click('#cross')
  await snap('fa')
  const channels = await page
    .locator('canvas')
    .first()
    .evaluate((c) => {
      const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      const counts = [0, 0, 0]
      for (let i = 0; i < pixels.length; i += 4)
        for (let k = 0; k < 3; k++)
          if (pixels[i + k] > 80 + Math.max(pixels[i + ((k + 1) % 3)], pixels[i + ((k + 2) % 3)])) counts[k]++
      return counts
    })
  console.log('DTI color FA signal', channels)
  assert.ok(channels.every((n) => n > 25))
  await page.click('#reset')
  const merge = page.locator('#bilateral')
  for (const [kind, counts] of [
    [0, [17, 27, 49, 103, 170]],
    [1, [17, 27, 49, 103, 156]],
  ]) {
    await page.locator('#types button').nth(kind).click()
    for (const [i, n] of counts.entries()) {
      await page.locator('#levels button').nth(i).click()
      assert.equal(await page.locator('.row').count(), n)
      await merge.click()
      assert.equal(await page.locator('.row').count(), [10, 15, 26, 53, kind ? 79 : 86][i])
      await merge.click()
    }
  }
  await page.click('#reset')
  await page.click('#isolate')
  await page.click('#multi')
  await page.fill('#query', 'CorticospinalTractRight')
  await page.press('#query', 'Enter')
  assert.equal(await page.locator('#chosen>div').count(), 2)
  await page.selectOption('#language', 'ja')
  await snap('dti-isolate')
  await modes.first().click()
  assert.equal(await page.locator('#source').innerText(), 'OpenMAP-T1')
  assert.equal(await page.locator('#isolate').getAttribute('aria-pressed'), 'false')
  await modes.last().click()
  assert.equal(await page.locator('#chosen>div').count(), 2)
  await page.click('#reset')
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('dti-mobile')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.selectOption('#language', 'en')
  await modes.first().click()
  await page.click('#reset')
  // English is the default, whatever the browser language.
  const japanese = await browser.newPage({ locale: 'ja-JP' })
  await japanese.goto(page.url())
  assert.equal(await japanese.locator('#language').inputValue(), 'en')
  await japanese.close()
  assert.equal(await page.locator('.slice-controls:visible').count(), 0)
  assert.equal(await page.locator('.fallback').count(), 0)
  assert.equal(await page.locator('.row').count(), 280)
  assert.equal(await page.locator('.row:disabled').count(), 2)
  assert.equal(await page.locator('#current').innerText(), 'Left thalamus')
  assert.deepEqual(await page.locator('.orient.left').allTextContents(), ['R', 'R', 'A'])
  assert.deepEqual(await page.locator('.orient.right').allTextContents(), ['L', 'L', 'P'])
  // Verify the actual rendered mask and picking against known Eve coordinates.
  for (const [id, side, mmX] of [
    [75, 'Left', -30],
    [76, 'Right', 32],
  ]) {
    await page.fill('#query', String(id))
    await page.press('#query', 'Enter')
    await page.click('#isolate')
    const name = side + ' hippocampus'
    assert.equal(await page.locator('#current').innerText(), name)
    assert.ok((await page.locator('#xyz').innerText()).startsWith('X ' + mmX + ' '))
    for (const view of ['Axial', 'Coronal']) {
      const panel = page.locator('canvas[aria-label="' + view + '"]')
      const counts = await panel.evaluate((c) => {
        const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
        const halves = [0, 0]
        for (let p = 0; p < pixels.length; p += 4) {
          const rgb = pixels.subarray(p, p + 3)
          if (Math.max(...rgb) - Math.min(...rgb) > 40) halves[Number((p / 4) % c.width >= c.width / 2)]++
        }
        return halves
      })
      const half = side === 'Left' ? 1 : 0
      assert.ok(counts[half] > 10 && counts[1 - half] === 0, view + ' ' + name + ' pixels ' + counts)
    }
    await page.click('#isolate')
    for (const view of ['Axial', 'Coronal']) {
      const panel = page.locator('canvas[aria-label="' + view + '"]')
      const rect = await panel.boundingBox()
      const scale = Math.min((rect.width - 26) / 181, (rect.height - 14) / (view === 'Axial' ? 217 : 181))
      const mmY = view === 'Axial' ? (side === 'Left' ? 1 : 2) : side === 'Left' ? -39 : -38
      await page.mouse.click(rect.x + rect.width / 2 - mmX * scale, rect.y + rect.height / 2 - mmY * scale)
      assert.equal(await page.locator('#current').innerText(), name)
      assert.ok((await page.locator('#xyz').innerText()).startsWith('X ' + mmX + ' '))
    }
  }
  await page.click('#reset')
  await page.click('#help')
  await page.keyboard.press('Escape')
  await page.fill('#query', 'hippo')
  await page.press('#query', 'Enter')
  assert.equal(await page.locator('#current').innerText(), 'Left hippocampus')
  await page.click('#isolate')
  await snap('solo')
  const position = await page.locator('#xyz').innerText()
  const model = page.locator('canvas').last()
  const box = await model.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  const before = await model.screenshot()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 87, y + 35, { steps: 9 })
  await page.mouse.up()
  await page.waitForTimeout(300)
  assert.ok(!before.equals(await model.screenshot()), 'isolated surface rotates')
  await page.mouse.wheel(0, -100)
  await model.click()
  const axial = page.locator('canvas').first()
  await axial.click()
  await page.mouse.wheel(0, 100)
  await axial.press('ArrowUp')
  assert.notEqual(await page.locator('#xyz').innerText(), position)
  const locked = async (name) => {
    assert.equal(await page.locator('#current').innerText(), name)
    assert.equal(await page.locator('#isolate').getAttribute('aria-pressed'), 'true')
  }
  await locked('Left hippocampus')
  // With the crosshairs moved off the hippocampus, only its pink tint may remain.
  const colorCount = () =>
    axial.evaluate((canvas) => {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let n = 0
      for (let i = 0; i < data.length; i += 4) {
        if (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) > 35)
          n++
      }
      return n
    })
  const isolatedPixels = await colorCount()
  await page.click('#isolate')
  assert.ok((await colorCount()) > isolatedPixels + 1000, 'only isolated region is colored until exit')
  await page.press('#query', 'Enter')
  await page.click('#isolate')
  await axial.click()
  await page.selectOption('#language', 'ja')
  await locked('左海馬')
  assert.equal(await page.locator('#isolate').innerText(), '固定を解除')
  await page.click('#center')
  assert.equal(await page.locator('#xyz').innerText(), position)
  await snap('japanese')
  await page.selectOption('#language', 'zh')
  await locked('左海马')
  await page.fill('#query', '左視床')
  await page.press('#query', 'Enter')
  await locked('左丘脑')
  await page.fill('#query', '左海马')
  await page.press('#query', 'Enter')
  await page.selectOption('#language', 'en')
  await locked('Left hippocampus')
  assert.equal(await page.locator('#isolate').getAttribute('aria-pressed'), 'true')
  await page.click('#isolate')
  await page.fill('#query', 'SFG_L')
  await page.press('#query', 'Enter')
  assert.equal(await page.locator('#current').innerText(), 'Left superior frontal gyrus')
  await page.fill('#query', '171')
  assert.equal(await page.locator('.row:visible:disabled').count(), 1)
  await page.click('#reset')
  const initial = await page.locator('#xyz').innerText()
  for (let i = 0; i < 5; i++) {
    await page.locator('#levels button').nth(i).click()
    assert.equal(await page.locator('.row').count(), [8, 20, 57, 138, 280][i])
    assert.equal(await page.locator('#xyz').innerText(), initial)
  }
  await page.click('#cross')
  assert.equal(await page.locator('#cross').getAttribute('aria-pressed'), 'false')
  await page.click('#overlay')
  assert.equal(await page.locator('#percent').innerText(), 'Off')
  await page.click('[aria-label="Expand Axial"]')
  await page.locator('canvas').first().click()
  assert.notEqual(await page.locator('#xyz').innerText(), initial)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.tile:visible').count(), 4)
  await page.click('#cite')
  assert.ok(await page.locator('#citation').isVisible())
  assert.equal(await page.locator('#citation a').getAttribute('href'), 'https://doi.org/10.1002/hbm.70063')
  assert.equal(await page.locator('#copy,#reference').count(), 0)
  assert.ok((await page.locator('footer small').textContent()).includes('V4'))
  await page.keyboard.press('Escape')
  await page.click('#reset')
  await page.locator('#types button').last().click()
  for (let i = 0; i < 5; i++) {
    await page.locator('#levels button').nth(i).click()
    assert.equal(await page.locator('.row').count(), [5, 19, 55, 70, 196][i])
  }
  await page.click('#reset')
  await page.locator('canvas').last().click()
  const picked = await page.locator('#current').innerText()
  console.log('3D pick', picked)
  assert.notEqual(picked, 'Left thalamus')
  assert.notEqual(picked, 'Outside atlas')
  await page.click('#reset')
  const selectRow = async (query) => {
    await page.fill('#query', query)
    await page.press('#query', 'Enter')
  }
  const sliceState = () =>
    page.evaluate(() => [
      document.querySelector('#xyz').textContent,
      ...Array.from(document.querySelectorAll('.slice-controls input'), (input) => input.value),
    ])
  const origin = await sliceState()
  await page.click('#multi')
  for (const count of [2, 1, 2]) {
    await model.click()
    assert.equal(await page.locator('#chosen>div').count(), count)
    assert.deepEqual(await sliceState(), origin)
  }
  await page.click('#multi')
  assert.deepEqual(await sliceState(), origin)
  const pair = () => page.click('#bilateral')
  await pair()
  for (const [type, counts] of [
    [0, [6, 11, 30, 70, 141]],
    [1, [4, 11, 29, 36, 99]],
  ]) {
    await page.locator('#types button').nth(type).click()
    for (const [i, n] of counts.entries()) {
      await page.locator('#levels button').nth(i).click()
      assert.equal(await page.locator('.row').count(), n)
    }
  }
  await page.locator('#types button').first().click()
  await page.fill('#query', '171')
  assert.equal(await page.locator('.row:visible').count(), 1)
  assert.match(await page.locator('.row:visible').innerText(), /—171/)
  await selectRow('76')
  assert.equal(await page.locator('#current').innerText(), 'Hippocampus')
  assert.match(await page.locator('#properties').innerText(), /75 \/ 76/)
  await page.click('#isolate')
  await page.fill('#query', 'hippo')
  await page.selectOption('#language', 'ja')
  await locked('海馬')
  await snap('paired')
  const colorsBySide = () =>
    axial.evaluate((c) => {
      const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      const sides = [0, 0]
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] - pixels[i + 1] > 35 && pixels[i + 2] - pixels[i + 1] > 20)
          sides[Number((i / 4) % c.width >= c.width / 2)]++
      }
      return sides
    })
  assert.ok(
    (await colorsBySide()).every((n) => n > 10),
    'pink tint on both hippocampi',
  )
  await pair()
  await locked('右海馬')
  await pair()
  await page.selectOption('#language', 'zh')
  await locked('海马')
  await selectRow('Hippo_L')
  await pair()
  await locked('左海马')
  await page.selectOption('#language', 'en')
  await page.click('#reset')
  await selectRow('Left hippocampus')
  const leftPosition = await sliceState()
  assert.notDeepEqual(leftPosition, origin)
  await page.click('#multi')
  await selectRow('右海马')
  assert.deepEqual(await sliceState(), leftPosition)
  await page.click('#center')
  assert.notDeepEqual(await sliceState(), leftPosition)
  await page.locator('#chosen>div button:first-child').first().click()
  assert.deepEqual(await sliceState(), leftPosition)
  const checked = page.locator('.row[aria-pressed=true]')
  assert.equal(await checked.count(), 2)
  await page.click('#isolate')
  await page.fill('#query', 'hippo')
  await page.selectOption('#language', 'ja')
  await snap('multi')
  await pair()
  assert.equal(await checked.count(), 1)
  assert.equal(await page.locator('#chosen').innerText(), '海馬')
  await selectRow('右視床')
  assert.equal(await checked.count(), 2)
  await snap('paired-multi')
  await selectRow('左視床')
  assert.deepEqual(await sliceState(), leftPosition)
  await pair()
  await page.fill('#query', 'hippo')
  assert.equal(await checked.count(), 2)
  assert.deepEqual(await page.locator('#chosen>div button:first-child').allTextContents(), [
    '左海馬',
    '右海馬',
  ])
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 90, y + 22, { steps: 5 })
  await page.mouse.up()
  await axial.click()
  await axial.press('ArrowDown')
  assert.equal(await checked.count(), 2)
  assert.equal(await page.locator('#isolate').getAttribute('aria-pressed'), 'true')
  await page.locator('#levels button').first().click()
  assert.ok((await checked.count()) >= 1)
  await page.locator('#levels button').last().click()
  assert.equal(await checked.count(), 2)
  const movedPosition = await sliceState()
  await page.locator('#chosen>div button:last-child').first().click()
  assert.equal(await checked.count(), 1)
  await selectRow('左視床')
  assert.equal(await checked.count(), 2)
  await page.click('#clear')
  assert.deepEqual(await sliceState(), movedPosition)
  const expectEmptyIsolation = async () => {
    assert.equal(await checked.count(), 0)
    assert.equal(await page.locator('#isolate').getAttribute('aria-pressed'), 'true')
    assert.ok(await page.locator('#isolate').isEnabled())
    assert.ok(await page.locator('#center').isDisabled())
    assert.equal(await colorCount(), 0)
    assert.deepEqual(await sliceState(), movedPosition)
  }
  await expectEmptyIsolation()
  const emptySurface = await model.screenshot()
  await snap('empty-isolate')
  await selectRow('左海馬')
  assert.equal(await checked.count(), 1)
  assert.equal(await page.locator('#isolate').getAttribute('aria-pressed'), 'true')
  assert.ok(!emptySurface.equals(await model.screenshot()))
  await page.locator('#chosen>div button:last-child').click()
  await expectEmptyIsolation()
  await selectRow('左海馬')
  await selectRow('左海馬')
  await expectEmptyIsolation()
  await page.click('#isolate')
  assert.equal(await page.locator('#isolate').getAttribute('aria-pressed'), 'false')
  assert.ok(await page.locator('#isolate').isDisabled())
  assert.ok((await colorCount()) > 0)
  await selectRow('左海馬')
  await selectRow('右海馬')
  await page.click('#isolate')
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('multi-mobile')
  const rightHippo = page.locator('.row:visible').filter({ hasText: '076' })
  await rightHippo.click()
  assert.equal(await checked.count(), 1)
  assert.deepEqual(await sliceState(), movedPosition)
  await rightHippo.click()
  assert.deepEqual(await sliceState(), movedPosition)
  assert.equal(await page.locator('.slice-controls:visible').count(), 3)
  await page.locator('.slice-controls button:last-child').first().click()
  assert.equal(await checked.count(), 2)
  assert.equal(await page.locator('#isolate').getAttribute('aria-pressed'), 'true')
  await page.click('#multi')
  await locked('右海馬')
  await page.click('#reset')
  for (const lang of ['en', 'zh', 'ja']) {
    await page.selectOption('#language', lang)
    assert.equal(await page.locator('h1').textContent(), 'JHU-MNI Eve Atlas Viewer')
    assert.equal(await page.title(), 'JHU-MNI Eve Atlas Viewer · OpenMAP-T1')
    const note = await page.locator('#translation-note').innerText()
    assert.ok(
      note.includes('GPT') &&
        note.includes({ en: 'official', ja: '正式版は英語', zh: '英文版为正式版本' }[lang]),
    )
    assert.equal(
      await page.locator('nav a[aria-label="GitHub"]').getAttribute('href'),
      'https://github.com/OishiLab/OpenMAP-T1',
    )
    assert.equal(
      await page.locator('#guide a').first().getAttribute('href'),
      'https://github.com/OishiLab/OpenMAP-T1',
    )
    for (const width of [1280, 1261, 1171, 1081, 1024, 921, 930, 768, 741, 651, 320, 356, 360, 386, 390]) {
      await page.setViewportSize({ width, height: 844 })
      const ok = await page.evaluate(() =>
        [
          'body',
          '.bar',
          '#toolbar',
          '#types button',
          '.status',
          'footer',
          '.region-options',
          '#multi',
          '#bilateral',
        ].every((s) => {
          const el = document.querySelector(s)
          return el.scrollWidth <= el.clientWidth + 1
        }),
      )
      assert.ok(ok, 'viewport overflow at ' + lang + width)
      const adjacent = await page.evaluate(() => {
        const toolbar = document.querySelector('#toolbar').getBoundingClientRect()
        for (const el of document.querySelectorAll('#toolbar > *')) {
          const rect = el.getBoundingClientRect()
          if (rect.height && (rect.bottom > toolbar.bottom + 1 || rect.top < toolbar.top - 1)) return false
        }
        const left = document.querySelector('.browser #multi').getBoundingClientRect()
        const right = document.querySelector('.browser #bilateral').getBoundingClientRect()
        return (
          left.height > 0 &&
          left.top === right.top &&
          left.right <= right.left &&
          right.left - left.right < 16
        )
      })
      assert.ok(adjacent, 'region buttons are side by side at ' + lang + width)
    }
  }
  assert.deepEqual(errors, [])
  await snap('mobile')
  await page.locator('footer').scrollIntoViewIfNeeded()
  await snap('footnote')
  await page.reload()
  await page.waitForSelector('.row')
  assert.equal(await page.locator('#language').inputValue(), 'ja')
  assert.equal(await page.locator('#current').innerText(), '左視床')
  const touch = await page.context().newCDPSession(page)
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  async function finger(type, x, y) {
    await touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  }
  const bars = page.locator('.slice-controls input')
  const positions = () => bars.evaluateAll((all) => all.map((el) => el.valueAsNumber))
  const initialPositions = await positions()
  await page.click('#isolate')
  await page.evaluate(() => window.scrollTo(0, 0))
  for (let i = 0; i < 3; i++) {
    const bar = bars.nth(i),
      tile = page.locator('.tile').nth(i)
    const before = await positions()
    const max = Number(await bar.getAttribute('max'))
    assert.equal(max, [181, 217, 181][i])
    const rect = await bar.boundingBox()
    const y = rect.y + rect.height / 2
    const start = rect.x + 9 + ((rect.width - 18) * (before[i] - 1)) / (max - 1)
    const end = rect.x + rect.width * 0.8
    await finger('touchStart', start, y)
    for (let k = 1; k <= 6; k++) await finger('touchMove', start + ((end - start) * k) / 6, y)
    await finger('touchEnd')
    const after = await positions()
    assert.ok(after[i] > before[i], 'touch drag moves slice ' + i)
    assert.deepEqual(
      after.map((v, j) => (i === j ? before[i] : v)),
      before,
    )
    assert.equal(await tile.locator('.slice').innerText(), after[i] + ' / ' + max)
    await tile.locator('.slice-controls button:first-child').click()
    assert.equal((await positions())[i], after[i] - 1)
    await locked('左視床')
  }
  await page.locator('.tile .icon').first().click()
  assert.equal(await page.locator('.slice-controls:visible').count(), 1)
  await bars.first().press('End')
  assert.equal((await positions())[0], 181)
  assert.ok(await page.locator('.big .slice-controls button:last-child').isDisabled())
  await bars.first().press('Home')
  assert.equal((await positions())[0], 1)
  assert.ok(await page.locator('.big .slice-controls button:first-child').isDisabled())
  await page.click('#center')
  assert.equal((await positions())[0], initialPositions[0])
  await snap('expanded-mobile')
  await page.click('#reset')
  assert.deepEqual(await positions(), initialPositions)
  console.log('Touch sliders passed')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
