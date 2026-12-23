import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/components/color-picker')
})

test('edits basic popover color with pad, fields, and focus return', async ({ page }) => {
  // color-picker.model.alpha
  const demo = page.getByTestId('color-picker-basic')
  const trigger = demo.getByRole('button', { name: /^Accent color:/ })
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await trigger.click()
  const panel = page.getByRole('dialog', { name: 'Accent color' })
  await expect(panel).toBeVisible()
  await expect(panel).toBeFocused()

  const pad = panel.locator('.yam3x-color-picker-panel__pad')
  const box = await pad.boundingBox()
  expect(box).toBeTruthy()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width - 2, box!.y + 2)
  await page.mouse.up()
  await expect(demo.getByTestId('color-picker-basic-output')).not.toContainText('#6750a4')

  const hex = panel.getByRole('textbox', { name: 'Hex' })
  await expect(hex).not.toHaveValue('#6750a4')
  await hex.fill('#00ff00')
  await hex.press('Enter')
  await expect(demo.getByTestId('color-picker-basic-output')).toContainText('#00ff00')
  await hex.fill('not-a-color')
  await hex.press('Enter')
  await expect(hex).toHaveValue('#00ff00')
  await expect(demo.getByTestId('color-picker-basic-output')).toContainText('#00ff00')

  const hue = panel.getByRole('slider', { name: 'Hue' })
  const beforeHue = await hue.inputValue()
  await hue.focus()
  await hue.press('ArrowRight')
  await expect(hue).toHaveValue(String(Number(beforeHue) + 1))

  const hueBox = await hue.boundingBox()
  expect(hueBox).toBeTruthy()
  await page.mouse.move(hueBox!.x + hueBox!.width * 0.5, hueBox!.y + hueBox!.height / 2)
  await page.mouse.down()
  await page.mouse.move(hueBox!.x + hueBox!.width + 80, hueBox!.y + hueBox!.height / 2 + 160)
  await page.mouse.up()
  await expect(hue).toHaveValue('360')
  await expect(demo.getByTestId('color-picker-basic-output')).not.toContainText('#00ff00')

  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')

  await trigger.click()
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()

  await trigger.click()
  await expect(panel).toBeVisible()
  await page.getByRole('heading', { name: 'Color picker' }).click()
  await expect(panel).toHaveCount(0)
})

test('edits alpha, switches formats, keeps alpha on RGB edits, and selects footer swatches', async ({
  page,
}) => {
  // color-picker.value.alpha
  const demo = page.getByTestId('color-picker-alpha')
  await demo.getByRole('button', { name: /^Overlay color:/ }).click()
  const panel = page.getByRole('dialog', { name: 'Overlay color' })
  await expect(panel).toBeVisible()
  await expect(panel.getByRole('textbox', { name: 'Hex' })).toHaveValue('#6750a4cc')
  await expect(panel.getByRole('group', { name: 'Standard colors' })).toBeVisible()

  const hexRadio = panel.getByRole('radio', { name: 'Hex' })
  await hexRadio.focus()
  await page.keyboard.press('ArrowRight')
  const rgb = panel.getByRole('radio', { name: 'RGB' })
  await expect(rgb).toBeFocused()
  await page.keyboard.press('Space')
  await expect(rgb).toBeChecked()
  const red = panel.getByRole('spinbutton', { name: 'Red' })
  await red.fill('255')
  await red.press('Enter')
  await expect(demo.getByTestId('color-picker-alpha-output')).toContainText('#ff50a4cc')
  await expect(panel.locator('.yam3x-color-picker-panel__preview-color')).toHaveCSS(
    'background-color',
    'rgba(255, 80, 164, 0.8)',
  )

  const alphaField = panel.getByRole('spinbutton', { name: 'Alpha' })
  await alphaField.fill('50')
  await alphaField.press('Enter')
  await expect(demo.getByTestId('color-picker-alpha-output')).toContainText('#ff50a480')

  await panel.getByRole('button', { name: 'Use #c2185bcc' }).click()
  await expect(demo.getByTestId('color-picker-alpha-output')).toContainText('#c2185bcc')
  await panel.getByRole('button', { name: 'Close' }).click()
})

test('supports inline and native dialog layouts, disabled state, and 200% text in RTL', async ({
  page,
}) => {
  // color-picker.layout.inline; color-picker.layout.dialog
  await page.setViewportSize({ width: 360, height: 900 })
  const demo = page.getByTestId('color-picker-layouts')
  const inline = demo.getByRole('group', { name: 'Inline color' })
  await expect(inline.locator('.yam3x-color-picker-panel')).toBeVisible()
  const inlineHex = inline.getByRole('textbox', { name: 'Hex' })
  await inlineHex.fill('#008577')
  await inlineHex.press('Enter')
  await expect(demo.getByTestId('color-picker-inline-output')).toHaveText('#008577ff')

  const dialogTrigger = demo.getByRole('button', { name: /^Dialog color:/ })
  await dialogTrigger.click()
  const dialog = page.getByRole('dialog', { name: 'Dialog color' })
  await expect(dialog).toBeVisible()
  const dialogHex = dialog.getByRole('textbox', { name: 'Hex' })
  await dialogHex.fill('#006a6a')
  await dialogHex.press('Enter')
  await expect(demo.getByTestId('color-picker-dialog-output')).toHaveText('#006a6a')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(dialogTrigger).toBeFocused()

  await dialogTrigger.click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(dialogTrigger).toBeFocused()

  await page.evaluate(() => {
    document.documentElement.style.fontSize = '32px'
    document.querySelector('[data-testid="color-picker-layouts"]')!.setAttribute('dir', 'rtl')
  })
  const sliderDirection = await inline
    .locator('.yam3x-color-picker-slider')
    .first()
    .evaluate((element) => getComputedStyle(element).direction)
  expect(sliderDirection).toBe('ltr')
  await expect(inline.locator('.yam3x-color-picker-panel')).toBeVisible()
  const box = await inline.boundingBox()
  expect(box).toBeTruthy()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(360)

  await demo.getByRole('checkbox', { name: 'Disabled' }).check()
  await expect(inlineHex).toBeDisabled()
  await expect(dialogTrigger).toBeDisabled()
})

test('keeps color content in Forced Colors Mode and uses a feature-detected eyedropper', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  const demo = page.getByTestId('color-picker-alpha')
  await demo.getByRole('button', { name: /^Overlay color:/ }).click()
  const panel = page.getByRole('dialog', { name: 'Overlay color' })
  const adjust = await panel
    .locator('.yam3x-color-picker-panel__pad')
    .evaluate((element) => getComputedStyle(element).forcedColorAdjust)
  expect(adjust).toBe('none')
  await page.keyboard.press('Escape')

  await page.addInitScript(() => {
    Object.defineProperty(window, 'EyeDropper', {
      configurable: true,
      value: class {
        open() {
          return Promise.resolve({ sRGBHex: '#00ff00' })
        }
      },
    })
  })
  await page.reload()
  await page
    .getByTestId('color-picker-alpha')
    .getByRole('button', { name: /^Overlay color:/ })
    .click()
  const reloaded = page.getByRole('dialog', { name: 'Overlay color' })
  await reloaded.getByRole('button', { name: 'Pick a color from the screen' }).click()
  await expect(page.getByTestId('color-picker-alpha-output')).toContainText('#00ff00cc')
})

test('hides the eyedropper in Electron embedded browsers', async ({ page }) => {
  // color-picker.eyedropper.availability
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: `${navigator.userAgent} Electron/40.0.0`,
    })
    class RejectingEyeDropper {
      open() {
        return Promise.reject(new DOMException('The user canceled the selection.', 'AbortError'))
      }
    }
    Object.defineProperty(window, 'EyeDropper', {
      configurable: true,
      value: RejectingEyeDropper,
    })
  })
  await page.reload()
  const demo = page.getByTestId('color-picker-alpha')
  await demo.getByRole('button', { name: /^Overlay color:/ }).click()
  const panel = page.getByRole('dialog', { name: 'Overlay color' })
  await expect(panel.getByRole('button', { name: 'Pick a color from the screen' })).toHaveCount(0)
})

test('shows a status message when the native eyedropper rejects immediately', async ({ page }) => {
  // color-picker.eyedropper.availability
  await page.addInitScript(() => {
    class RejectingEyeDropper {
      open() {
        return Promise.reject(new DOMException('The user canceled the selection.', 'AbortError'))
      }
    }
    Object.defineProperty(window, 'EyeDropper', {
      configurable: true,
      value: RejectingEyeDropper,
    })
  })
  await page.reload()
  const demo = page.getByTestId('color-picker-alpha')
  await demo.getByRole('button', { name: /^Overlay color:/ }).click()
  const panel = page.getByRole('dialog', { name: 'Overlay color' })
  await panel.getByRole('button', { name: 'Pick a color from the screen' }).click()
  await expect(panel.getByRole('status')).toHaveText(
    'Screen color picking is unavailable in this browser. Open the page in a full browser tab.',
  )
  await expect(demo.getByTestId('color-picker-alpha-output')).toContainText('#6750a4cc')
})
