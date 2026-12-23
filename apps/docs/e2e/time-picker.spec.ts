import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { selectM3Option } from './test-utils'

function roleColor(page: Page, role: string) {
  return page.evaluate((name) => {
    const hex = getComputedStyle(document.documentElement)
      .getPropertyValue(`--md-sys-color-${name}`)
      .trim()
      .slice(1)
    const value = Number.parseInt(hex, 16)
    return `rgb(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255})`
  }, role)
}

test.describe('Time picker', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 9, 5, 13, 7))
  })

  test('commits dial selection and restores focus to the trigger', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await expect(dialog).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(trigger).toHaveAttribute('aria-controls', (await dialog.getAttribute('id')) ?? '')
    await expect(dialog.locator('.yam3x-time-picker__dial')).toHaveCSS('width', '256px')
    await expect(dialog.locator('.yam3x-time-picker__headline')).toHaveCount(0)
    await expect(
      dialog.locator('.yam3x-time-picker__dial-item[data-dial-value="11"]'),
    ).not.toHaveClass(/is-inner/)
    await expect(dialog.locator('.yam3x-time-picker__dial-item[data-dial-value="12"]')).toHaveClass(
      /is-inner/,
    )
    await expect(dialog.locator('.yam3x-time-picker__dial-item[data-dial-value="20"]')).toHaveClass(
      /is-inner/,
    )
    const hourSelector = dialog.locator('.yam3x-time-picker__selector[aria-label="Hour"]')
    const minuteSelector = dialog.locator('.yam3x-time-picker__selector[aria-label="Minute"]')
    const hourBox = await hourSelector.boundingBox()
    const minuteBox = await minuteSelector.boundingBox()
    expect(hourBox).not.toBeNull()
    expect(minuteBox).not.toBeNull()
    expect(hourBox!.width).toBe(132)
    expect(hourBox!.height).toBe(120)
    expect(minuteBox!.width).toBe(100)
    expect(minuteBox!.height).toBe(120)
    await expect(dialog.getByRole('radiogroup', { name: 'AM or PM' })).toHaveCount(0)
    await expect(dialog.getByRole('button', { name: 'Hour 20' })).toBeEnabled()
    // switch.a11y.focus and input-mode toggle placement
    const modeToggle = dialog.getByRole('button', { name: 'Enter time manually' })
    await expect(
      dialog.locator('.yam3x-time-picker__actions .yam3x-time-picker__mode-toggle'),
    ).toHaveCount(1)
    const toggleBox = await modeToggle.boundingBox()
    const cancelBox = await dialog.getByRole('button', { name: 'Cancel' }).boundingBox()
    expect(toggleBox!.x).toBeLessThan(cancelBox!.x)
    await page.keyboard.press('Tab')
    await expect(minuteSelector).toBeFocused()
    await expect(minuteSelector).toHaveCSS('outline-width', '3px')
    await expect(minuteSelector).toHaveCSS('outline-offset', '2px')
    await expect(minuteSelector).toHaveCSS('outline-color', await roleColor(page, 'secondary'))
    await dialog.getByRole('button', { name: 'Hour 20' }).click()
    await dialog.getByRole('button', { name: 'Minute 0 of 60' }).click()
    await dialog.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByText(/Last submitted: 08:00 PM/)).toBeVisible()
    await expect(trigger).toBeFocused()
  })

  test('activates dial values and localized period options from the keyboard', async ({ page }) => {
    // time-picker.a11y.keyboard
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const eight = dialog.getByRole('button', { name: 'Hour 8 of 12', exact: true })
    await eight.focus()
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('group', { name: 'Minute' })).toBeVisible()
    await expect(dialog.locator('.yam3x-time-picker__dial-item[tabindex="0"]')).toBeFocused()
    await dialog.getByRole('button', { name: 'Minute 0 of 60' }).click()

    const period = dialog.getByRole('radiogroup', { name: 'AM or PM' })
    const am = period.getByRole('radio', { name: 'AM' })
    const pm = period.getByRole('radio', { name: 'PM' })
    await expect(pm).toHaveAttribute('aria-checked', 'true')
    await am.focus()
    await page.keyboard.press('Space')
    await expect(am).toHaveAttribute('aria-checked', 'true')
    await expect(dialog.locator('.yam3x-time-picker__selector[aria-label="Hour"]')).toContainText(
      '8',
    )
    await page.keyboard.press('ArrowRight')
    await expect(pm).toBeFocused()
    await expect(pm).toHaveAttribute('aria-checked', 'true')
  })

  test('cancel discards a draft and Escape closes the modal', async ({ page }) => {
    await page.goto('/components/time-picker')
    const initialValue = (await page
      .locator('.time-picker-example > p')
      .first()
      .textContent())!.split(' · ')[0]!
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await dialog.getByRole('button', { name: 'Hour 2 of 12', exact: true }).click()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.locator('.time-picker-example > p').first()).toContainText(initialValue)
    await trigger.click()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('edits localized 12-hour time, period and optional seconds together', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    await page.getByLabel('Show seconds').check()
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const hourSelector = dialog.locator('.yam3x-time-picker__selector[aria-label="Hour"]')
    await expect
      .poll(async () => (await hourSelector.boundingBox())?.width ?? 0)
      .toBeGreaterThan(95)
    const hourBox = await hourSelector.boundingBox()
    const period = dialog.getByRole('radiogroup', { name: 'AM or PM' })
    const periodBox = await period.boundingBox()
    expect(hourBox).not.toBeNull()
    expect(periodBox).not.toBeNull()
    expect(hourBox!.width).toBe(100)
    expect(hourBox!.height).toBe(120)
    expect(periodBox!.width).toBe(56)
    expect(periodBox!.height).toBe(120)
    await dialog.locator('.yam3x-time-picker__selector[aria-label="Second"]').focus()
    await page.keyboard.press('Tab')
    const selectedPeriod = period.getByRole('radio', { name: 'PM' })
    await expect(selectedPeriod).toBeFocused()
    await expect(selectedPeriod).toHaveCSS('outline-width', '3px')
    await expect(selectedPeriod).toHaveCSS('outline-color', await roleColor(page, 'secondary'))
    await dialog.getByRole('button', { name: 'Enter time manually' }).click()
    await expect(period.getByRole('radio', { name: 'PM' })).toHaveAttribute('aria-checked', 'true')
    const hourInput = dialog.getByRole('textbox', { name: 'Hour' })
    await hourInput.focus()
    await expect(hourInput).toHaveCSS('outline-width', '2px')
    await expect(hourInput).toHaveCSS('outline-offset', '0px')
    await expect(hourInput).toHaveCSS('outline-color', await roleColor(page, 'primary'))
    await expect(hourInput).toHaveCSS(
      'background-color',
      await roleColor(page, 'surface-container-lowest'),
    )
    await expect(hourInput).toHaveCSS('color', await roleColor(page, 'primary'))
    await expect(dialog.locator('.yam3x-time-picker__input-label')).toHaveCount(0)
    await hourInput.fill('01')
    await dialog.getByRole('textbox', { name: 'Minute' }).fill('08')
    await dialog.getByRole('textbox', { name: 'Second' }).fill('09')
    await expect(dialog.getByRole('textbox', { name: 'Second' })).toHaveValue('09')
    await dialog.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByText(/Last submitted: 01:08:09 PM/)).toBeVisible()
  })

  test('selects time with scroll fields and switches back from manual entry', async ({ page }) => {
    // time-picker.scroll.fields, time-picker.scroll.mode-toggle, time-picker.scroll.geometry
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    await selectM3Option(page, page.getByLabel('Mode'), 'scroll')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await expect(dialog).toHaveClass(/is-scroll-mode/)
    await expect(dialog.locator('.yam3x-time-picker__dial')).toHaveCount(0)
    const hour = dialog.getByRole('spinbutton', { name: 'Hour' })
    const minute = dialog.getByRole('spinbutton', { name: 'Minute' })
    await expect(hour).toBeFocused()
    await expect(hour).toHaveAttribute('aria-valuenow', '18')
    await expect(minute).toHaveAttribute('aria-valuenow', '0')
    await hour.press('ArrowDown')
    await expect(hour).toHaveAttribute('aria-valuenow', '19')
    await minute.press('ArrowDown')
    await expect(minute).toHaveAttribute('aria-valuenow', '1')
    await expect(hour).toHaveCSS('inline-size', '100px')
    await expect(hour).toHaveCSS('block-size', '120px')
    await dialog.getByRole('button', { name: 'Enter time manually' }).click()
    await expect(dialog.getByRole('textbox', { name: 'Hour' })).toHaveValue('19')
    const useScroll = dialog.getByRole('button', { name: 'Use scroll fields' })
    await expect(useScroll).toBeVisible()
    await useScroll.click()
    await expect(dialog.getByRole('spinbutton', { name: 'Hour' })).toBeFocused()
    await dialog.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByText(/Last submitted: 07:01 PM/)).toBeVisible()
  })

  test('maps 12-hour scroll fields and the period group without changing the stored value', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    await selectM3Option(page, page.getByLabel('Mode'), 'scroll')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const hour = dialog.getByRole('spinbutton', { name: 'Hour' })
    const period = dialog.getByRole('radiogroup', { name: 'AM or PM' })
    await expect(hour).toHaveAttribute('aria-valuenow', '6')
    const pm = period.getByRole('radio', { name: 'PM' })
    const am = period.getByRole('radio', { name: 'AM' })
    await expect(pm).toHaveAttribute('aria-checked', 'true')
    await expect(pm).toHaveCSS('background-color', await roleColor(page, 'primary-container'))
    await expect(am).toHaveCSS(
      'background-color',
      await roleColor(page, 'surface-container-lowest'),
    )
    const periodBox = await period.boundingBox()
    expect(periodBox).not.toBeNull()
    expect(periodBox!.width).toBe(56)
    expect(periodBox!.height).toBe(120)
    await hour.press('ArrowDown')
    await expect(hour).toHaveAttribute('aria-valuenow', '7')
    await dialog.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByText(/Last submitted: 07:00 PM/)).toBeVisible()
  })

  test('wraps optional seconds without clipping the compact scroll dialog', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 390, height: 600 })
    await page.goto('/components/time-picker')
    await page.getByLabel('Show seconds').check()
    await selectM3Option(page, page.getByLabel('Mode'), 'scroll')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const fields = dialog.getByRole('spinbutton')
    await expect(fields).toHaveCount(3)
    const hourBox = await fields.nth(0).boundingBox()
    const secondBox = await fields.nth(2).boundingBox()
    expect(hourBox).not.toBeNull()
    expect(secondBox).not.toBeNull()
    expect(secondBox!.y).toBeGreaterThan(hourBox!.y + hourBox!.height - 1)
    await expect
      .poll(() => dialog.evaluate((element) => element.scrollHeight - element.clientHeight))
      .toBe(0)
    await dialog.getByRole('button', { name: 'Enter time manually' }).click()
    await dialog.getByRole('button', { name: 'Use scroll fields' }).click()
    await expect(dialog.getByRole('spinbutton')).toHaveCount(3)
  })

  test('blocks out-of-range scroll values and clears the error when corrected', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    await selectM3Option(page, page.getByLabel('Mode'), 'scroll')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const hour = dialog.getByRole('spinbutton', { name: 'Hour' })
    await hour.press('Home')
    await expect(hour).toHaveAttribute('aria-valuenow', '0')
    await expect(hour).toHaveAttribute('aria-invalid', 'true')
    await expect(dialog.getByRole('alert')).toContainText('outside the allowed range')
    await expect(dialog.getByRole('button', { name: 'OK' })).toBeDisabled()
    for (let index = 0; index < 8; index += 1) await hour.press('ArrowDown')
    await expect(hour).toHaveAttribute('aria-valuenow', '8')
    await expect(hour).not.toHaveAttribute('aria-invalid', 'true')
    await expect(dialog.getByRole('alert')).toHaveCount(0)
    await expect(dialog.getByRole('button', { name: 'OK' })).toBeEnabled()
  })

  test('keeps a one-digit input editable until the second digit is entered', async ({ page }) => {
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await dialog.getByRole('button', { name: 'Enter time manually' }).click()
    const hour = dialog.getByRole('textbox', { name: 'Hour' })
    await hour.fill('')
    await hour.pressSequentially('1')
    await expect(hour).toHaveValue('1')
    await hour.pressSequentially('1')
    await expect(hour).toHaveValue('11')
    await dialog.getByRole('textbox', { name: 'Minute' }).focus()
    await expect(hour).toHaveValue('11')
    await dialog.getByRole('button', { name: 'OK' }).click()
    await expect(trigger).toContainText('11:00')
  })

  test('fills both AM/PM segments evenly in composable controls', async ({ page }) => {
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    const composition = page.locator('details.time-picker-example__composition')
    await composition.locator('summary').click()

    const periodGroups = composition.locator('.yam3x-time-picker__period')
    await expect(periodGroups).toHaveCount(3)
    for (const period of await periodGroups.all()) {
      const groupBox = await period.boundingBox()
      const amBox = await period.getByRole('radio', { name: 'AM' }).boundingBox()
      const pmBox = await period.getByRole('radio', { name: 'PM' }).boundingBox()
      expect(groupBox).not.toBeNull()
      expect(amBox).not.toBeNull()
      expect(pmBox).not.toBeNull()
      expect(Math.abs(amBox!.height - pmBox!.height)).toBeLessThanOrEqual(1)
      const gap = await period.evaluate(
        (element) => Number.parseFloat(getComputedStyle(element).rowGap) || 0,
      )
      expect(Math.abs(amBox!.height + pmBox!.height + gap - groupBox!.height)).toBeLessThanOrEqual(
        2,
      )
    }
    const scroll = composition.locator('.yam3x-time-picker__surface--inline.is-scroll-mode')
    await scroll.getByRole('button', { name: 'Enter time manually' }).click()
    await expect(scroll.getByRole('textbox', { name: 'Hour' })).toBeVisible()
    await scroll.getByRole('button', { name: 'Use scroll fields' }).click()
    await expect(scroll.getByRole('spinbutton', { name: 'Hour' })).toBeVisible()
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    await expect(scroll.getByRole('radiogroup')).toHaveCount(0)
    const fieldBox = await scroll.getByRole('spinbutton').first().boundingBox()
    const toggleBox = await scroll
      .getByRole('button', { name: 'Enter time manually' })
      .boundingBox()
    expect(fieldBox).not.toBeNull()
    expect(toggleBox).not.toBeNull()
    expect(
      Math.abs(fieldBox!.y + fieldBox!.height / 2 - (toggleBox!.y + toggleBox!.height / 2)),
    ).toBeLessThanOrEqual(1)
  })

  test('manual input exposes labeled fields and prevents a bound-invalid commit', async ({
    page,
  }) => {
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await dialog.getByRole('button', { name: 'Enter time manually' }).click()
    const hour = dialog.getByRole('textbox', { name: 'Hour' })
    const minute = dialog.getByRole('textbox', { name: 'Minute' })
    await expect(hour).toBeVisible()
    await hour.fill('07')
    await minute.fill('30')
    await expect(dialog.getByRole('button', { name: 'OK' })).toBeDisabled()
    await expect(dialog.getByRole('alert')).toContainText('outside the allowed range')
    await hour.fill('08')
    await expect(dialog.getByRole('button', { name: 'OK' })).toBeEnabled()
    await dialog.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByText(/Last submitted: 08:30/)).toBeVisible()
  })

  test('localizes dial value and mode-toggle names without visible input labels', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/zh/components/time-picker')
    const trigger = page.getByRole('button', { name: /提醒时间/ })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: '提醒时间' })
    await expect(
      dialog.locator('.yam3x-time-picker__dial-item[data-dial-value="13"]'),
    ).toHaveAttribute('aria-label', '13 小时')
    await dialog.getByRole('button', { name: '手动输入时间' }).click()
    const hour = dialog.getByRole('textbox', { name: '小时' })
    await expect(hour).toBeVisible()
    await expect(dialog.locator('.yam3x-time-picker__input-label')).toHaveCount(0)
    const useDial = dialog.getByRole('button', { name: '使用时钟表盘' })
    await expect(useDial).toHaveAttribute('title', '使用时钟表盘')
    await useDial.click()
    await expect(dialog.getByRole('button', { name: '手动输入时间' })).toBeVisible()
  })

  test('uses horizontal dial layout when desktop height is constrained and input-only on a compact viewport', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 480 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    let dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await expect(dialog).toHaveClass(/is-horizontal/)
    await expect(dialog).not.toHaveClass(/is-input-only/)
    await expect(dialog).toHaveCSS('width', '572px')
    await expect(dialog).toHaveCSS('height', '376px')
    await expect(dialog.locator('.yam3x-time-picker__dial')).toHaveCSS('width', '256px')
    let period = dialog.getByRole('radiogroup', { name: 'AM or PM' })
    await expect(period).toBeVisible()
    await expect
      .poll(async () => {
        const box = await period.boundingBox()
        return box && [box.width, box.height]
      })
      .toEqual([216, 56])
    await expect
      .poll(() => dialog.evaluate((element) => element.scrollHeight - element.clientHeight))
      .toBe(0)
    await page.keyboard.press('Escape')

    await page.setViewportSize({ width: 390, height: 390 })
    await page.getByRole('button', { name: /Reminder time/ }).click()
    dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await expect(dialog).toHaveClass(/is-input-only/)
    await expect(dialog.locator('.yam3x-time-picker__dial')).toHaveCount(0)
    await expect(dialog.getByRole('textbox', { name: 'Hour' })).toBeVisible()
    period = dialog.getByRole('radiogroup', { name: 'AM or PM' })
    await expect(period).toBeVisible()
    await expect
      .poll(async () => {
        const box = await period.boundingBox()
        return box && [box.width, box.height]
      })
      .toEqual([56, 120])
    await expect
      .poll(() => dialog.evaluate((element) => element.scrollHeight - element.clientHeight))
      .toBe(0)
  })

  test('allows pointer drag on the desktop dial and commits the selected hour', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const dial = dialog.locator('.yam3x-time-picker__dial')
    await dial.locator('.yam3x-time-picker__dial-item[data-dial-value="12"]').click()
    await dialog.locator('.yam3x-time-picker__selector[aria-label="Hour"]').click()
    const selector = dialog.locator('.yam3x-time-picker__dial-selector')
    await expect(selector).toHaveCSS('left', '128px')
    await expect(selector).toHaveCSS('top', '64px')
    const rect = await dial.boundingBox()
    expect(rect).not.toBeNull()
    const x = rect!.x + rect!.width / 2 + Math.sin((4 * Math.PI) / 3) * 104
    const y = rect!.y + rect!.height / 2 - Math.cos((4 * Math.PI) / 3) * 104
    await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + rect!.height / 2)
    await page.mouse.down()
    await page.mouse.move(x, y, { steps: 6 })
    const surface = dialog
    await expect(surface).toHaveClass(/is-dragging/)
    await expect
      .poll(() =>
        selector.evaluate((element) => Number.parseFloat((element as HTMLElement).style.left)),
      )
      .toBeCloseTo(38, 0)
    await expect(selector).toHaveCSS('top', '180px')
    await expect(selector).toHaveCSS('transition-duration', '0s')
    await page.mouse.up()
    await expect(surface).not.toHaveClass(/is-dragging/)
    await expect(dialog.locator('.yam3x-time-picker__selector[aria-label="Hour"]')).toContainText(
      '08',
    )
    await dialog.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByText(/Last submitted: 08:/)).toBeVisible()
  })

  test('keeps the standalone dial selector from transitioning behind fast pointer movement', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    const composition = page.locator('.time-picker-example__composition')
    await composition.locator('summary').click()
    const standalone = composition.locator('.yam3x-time-picker__surface--inline').first()
    const dial = standalone.locator('.yam3x-time-picker__dial')
    await dial.scrollIntoViewIfNeeded()
    const rect = await dial.boundingBox()
    expect(rect).not.toBeNull()
    const centerX = rect!.x + rect!.width / 2
    const centerY = rect!.y + rect!.height / 2
    await page.mouse.move(centerX, centerY)
    await page.mouse.down()
    await page.mouse.move(centerX + 90, centerY, { steps: 2 })
    await expect(standalone.locator('.yam3x-time-picker__control')).toHaveClass(/is-dragging/)
    await expect(standalone).toHaveClass(/is-dragging/)
    await expect(standalone.locator('.yam3x-time-picker__dial-selector')).toHaveCSS(
      'transition-duration',
      '0s',
    )
    await page.mouse.move(centerX, centerY - 100, { steps: 2 })
    await page.mouse.up()
    await expect(standalone).not.toHaveClass(/is-dragging/)
    await expect(composition.locator('p').last()).toContainText('Current value:')
    const timeInput = composition.locator('.yam3x-time-picker__surface--inline').nth(1)
    await timeInput.getByRole('textbox', { name: 'Hour' }).fill('19')
    await timeInput.getByRole('textbox', { name: 'Minute' }).fill('45')
    await expect(
      standalone.locator('.yam3x-time-picker__selector[aria-label="Hour"]'),
    ).toContainText('19')
    await expect(composition.locator('p').last()).toContainText('7:45 PM')
  })

  test('keeps the docked panel inside the desktop viewport and dismisses it predictably', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Presentation'), 'docked')
    const root = page.locator('.yam3x-time-picker').first()
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await root.evaluate((element) => {
      Object.assign((element as HTMLElement).style, {
        position: 'fixed',
        inset: 'auto auto 16px 16px',
        zIndex: '999',
      })
    })
    await trigger.click()
    const panel = page.getByRole('dialog', { name: 'Reminder time' })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(panel).toBeVisible()
    await expect(panel).toHaveCSS('position', 'fixed')
    const geometry = await panel.evaluate((element) => {
      const rect = element.getBoundingClientRect()
      const triggerRect = document
        .querySelector('.yam3x-time-picker__trigger')!
        .getBoundingClientRect()
      return {
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
        triggerTop: triggerRect.top,
        width: innerWidth,
        height: innerHeight,
      }
    })
    expect(geometry.left).toBeGreaterThanOrEqual(0)
    expect(geometry.top).toBeGreaterThanOrEqual(0)
    expect(geometry.right).toBeLessThanOrEqual(geometry.width)
    expect(geometry.bottom).toBeLessThanOrEqual(geometry.height)
    expect(geometry.bottom).toBeLessThanOrEqual(geometry.triggerTop)
    await page.mouse.click(1100, 100)
    await expect(panel).toBeHidden()

    await trigger.click()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('switches a space-constrained docked dial to complete input controls instead of clipping it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 735, height: 536 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Presentation'), 'docked')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    await page.getByRole('button', { name: /Reminder time/ }).click()

    const panel = page.getByRole('dialog', { name: 'Reminder time' })
    await expect(panel).toHaveClass(/is-input-only/)
    await expect(panel.locator('.yam3x-time-picker__dial')).toBeHidden()
    const hourInput = panel.getByRole('textbox', { name: 'Hour' })
    await expect(hourInput).toBeVisible()
    await expect(hourInput).toBeFocused()
    await expect(panel.getByRole('textbox', { name: 'Minute' })).toBeVisible()
    await expect
      .poll(() => panel.evaluate((element) => element.scrollHeight - element.clientHeight))
      .toBe(0)

    await page.setViewportSize({ width: 1280, height: 1200 })
    await expect(panel).not.toHaveClass(/is-input-only/)
    await expect(panel.locator('.yam3x-time-picker__dial')).toBeVisible()
    await expect(panel.locator('.yam3x-time-picker__selector[aria-pressed="true"]')).toBeFocused()
    await expect(panel.getByRole('button', { name: 'Enter time manually' })).toBeVisible()
  })

  test('keeps docked manual entry attached to its trigger and removes duplicate time controls', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Presentation'), 'docked')
    await selectM3Option(page, page.getByLabel('Time format'), '24')

    const root = page.locator('.yam3x-time-picker').first()
    await root.evaluate((element) => {
      Object.assign((element as HTMLElement).style, {
        position: 'fixed',
        inset: 'auto auto 16px 16px',
        zIndex: '999',
      })
    })
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await trigger.click()
    const panel = page.getByRole('dialog', { name: 'Reminder time' })
    await expect(panel.locator('.yam3x-time-picker__dial')).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Enter time manually' })).toBeVisible()
    await panel.getByRole('button', { name: 'Enter time manually' }).click()

    const hour = panel.getByRole('textbox', { name: 'Hour' })
    const minute = panel.getByRole('textbox', { name: 'Minute' })
    await expect(hour).toBeFocused()
    await expect(panel.locator('.yam3x-time-picker__selector')).toHaveCount(0)
    const modeToggle = panel.getByRole('button', { name: 'Use clock dial' })
    await expect(modeToggle).toBeVisible()
    await expect(modeToggle).toHaveAttribute('title', 'Use clock dial')
    await hour.fill('17')
    await minute.fill('45')

    await expect
      .poll(() =>
        panel.evaluate((element) => {
          const panelRect = element.getBoundingClientRect()
          const triggerRect = document
            .querySelector('.yam3x-time-picker__trigger')!
            .getBoundingClientRect()
          return Math.round(triggerRect.top - panelRect.bottom)
        }),
      )
      .toBe(8)
    await expect
      .poll(() => panel.evaluate((element) => element.scrollHeight - element.clientHeight))
      .toBe(0)
    await modeToggle.click()
    await expect(panel.locator('.yam3x-time-picker__selector')).toHaveCount(2)
    await expect(panel.getByRole('button', { name: 'Enter time manually' })).toHaveAttribute(
      'title',
      'Enter time manually',
    )
    await panel.getByRole('button', { name: 'Enter time manually' }).click()
    await panel.getByRole('button', { name: 'OK' }).click()
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(page.getByText(/Last submitted: 05:45 PM/)).toBeVisible()
  })

  test('inherits RTL layout while keeping time values and dial progression chronological', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    const root = page.locator('.yam3x-time-picker').first()
    await root.evaluate((element) => {
      element.setAttribute('dir', 'rtl')
    })
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const headerValue = dialog.locator('.yam3x-time-picker__header-value')
    await expect(headerValue).toHaveCSS('direction', 'rtl')
    const hourBox = await dialog
      .locator('.yam3x-time-picker__selector[aria-label="Hour"]')
      .boundingBox()
    const minuteBox = await dialog
      .locator('.yam3x-time-picker__selector[aria-label="Minute"]')
      .boundingBox()
    const periodBox = await dialog.getByRole('radiogroup', { name: 'AM or PM' }).boundingBox()
    expect(hourBox).not.toBeNull()
    expect(minuteBox).not.toBeNull()
    expect(periodBox).not.toBeNull()
    expect(periodBox!.x).toBeLessThan(hourBox!.x)
    expect(hourBox!.x).toBeLessThan(minuteBox!.x)

    const hour = dialog.locator('.yam3x-time-picker__selector[aria-label="Hour"]')
    await dialog.locator('.yam3x-time-picker__dial-item[aria-pressed="true"]').focus()
    await page.keyboard.press('ArrowUp')
    await expect(hour).toContainText('07')
    const ok = dialog.getByRole('button', { name: 'OK' })
    await hour.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(ok).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(hour).toBeFocused()

    await dialog.getByRole('button', { name: 'Enter time manually' }).click()
    const hourInput = dialog.getByRole('textbox', { name: 'Hour' })
    const minuteInput = dialog.getByRole('textbox', { name: 'Minute' })
    const hourInputBox = await hourInput.boundingBox()
    const minuteInputBox = await minuteInput.boundingBox()
    expect(hourInputBox).not.toBeNull()
    expect(minuteInputBox).not.toBeNull()
    expect(hourInputBox!.x).toBeLessThan(minuteInputBox!.x)
  })

  test('honors reduced motion and forced-colors focus treatment', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
    await page.goto('/components/time-picker')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const selected = dialog.locator('.yam3x-time-picker__selector[aria-pressed="true"]')
    await selected.focus()
    await expect(selected).toHaveCSS('transition-duration', '0s')
    await expect(selected).toHaveCSS('forced-color-adjust', 'none')
    const highlight = await page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.backgroundColor = 'Highlight'
      document.body.append(probe)
      const color = getComputedStyle(probe).backgroundColor
      probe.remove()
      return color
    })
    await expect(selected).toHaveCSS('background-color', highlight)
  })

  test('uses the Material dial and selection roles in light and dark themes', async ({ page }) => {
    // time-picker.color.roles
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '24')
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const face = dialog.locator('.yam3x-time-picker__dial')
    const selected = dialog.locator('.yam3x-time-picker__selector[aria-pressed="true"]')
    const colors = async () =>
      page.evaluate(() => {
        const resolve = (token: string) => {
          const probe = document.createElement('span')
          probe.style.backgroundColor = `var(${token})`
          document.body.append(probe)
          const color = getComputedStyle(probe).backgroundColor
          probe.remove()
          return color
        }
        return {
          primary: resolve('--md-sys-color-primary'),
          surfaceLowest: resolve('--md-sys-color-surface-container-lowest'),
        }
      })

    let roles = await colors()
    await expect(face).toHaveCSS('background-color', roles.surfaceLowest)
    await expect(selected).toHaveCSS('background-color', roles.surfaceLowest)
    await expect(selected).toHaveCSS('color', roles.primary)
    await expect(face).toHaveCSS('width', '256px')
    await expect(face).toHaveCSS('height', '256px')
    await expect(dialog.locator('.yam3x-time-picker__selector').first()).toHaveCSS('width', '132px')
    await expect(dialog.locator('.yam3x-time-picker__selector').first()).toHaveCSS(
      'height',
      '120px',
    )
    const lightFace = await face.evaluate((element) => getComputedStyle(element).backgroundColor)
    const lightSelection = await selected.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    )

    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('switch', { name: 'Switch to dark theme' }).click()
    await trigger.click()
    roles = await colors()
    await expect(face).toHaveCSS('background-color', roles.surfaceLowest)
    await expect(selected).toHaveCSS('background-color', roles.surfaceLowest)
    await expect(selected).toHaveCSS('color', roles.primary)
    await expect(face).not.toHaveCSS('background-color', lightFace)
    await expect(selected).not.toHaveCSS('background-color', lightSelection)
  })

  test('maps Input token roles and official field dimensions', async ({ page }) => {
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const roles = await page.evaluate(() => {
      const resolve = (token: string) => {
        const probe = document.createElement('span')
        probe.style.color = `var(${token})`
        document.body.append(probe)
        const color = getComputedStyle(probe).color
        probe.remove()
        return color
      }
      return {
        primaryContainer: resolve('--md-sys-color-primary-container'),
        onPrimaryContainer: resolve('--md-sys-color-on-primary-container'),
        surfaceLowest: resolve('--md-sys-color-surface-container-lowest'),
      }
    })
    const selectedPeriod = dialog.locator('.yam3x-time-picker__period button[aria-checked="true"]')
    await expect(selectedPeriod).toHaveCSS('background-color', roles.primaryContainer)
    await expect(selectedPeriod).toHaveCSS('color', roles.onPrimaryContainer)
    await expect(dialog.locator('.yam3x-time-picker__period')).toHaveCSS('width', '56px')
    await expect(dialog.locator('.yam3x-time-picker__period')).toHaveCSS('height', '120px')

    await dialog.getByRole('button', { name: 'Enter time manually' }).click()
    const hour = dialog.getByRole('textbox', { name: 'Hour' })
    await expect(hour).toHaveCSS('width', '100px')
    await expect(hour).toHaveCSS('height', '120px')
    await expect(hour).toHaveCSS('background-color', roles.surfaceLowest)
    await expect(dialog.locator('.yam3x-time-picker__period')).toHaveCSS('height', '120px')
    await expect(dialog.locator('.yam3x-time-picker__input-label')).toHaveCount(0)
  })

  test('traps keyboard focus within the modal and returns it to the trigger', async ({ page }) => {
    await page.goto('/components/time-picker')
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const first = dialog.locator('.yam3x-time-picker__selector[aria-pressed="true"]')
    const last = dialog.getByRole('button', { name: 'OK' })
    await expect(first).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(last).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(first).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('Escape closes the modal after pointer interaction on the dial', async ({ page }) => {
    await page.goto('/components/time-picker')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    const dial = dialog.locator('.yam3x-time-picker__dial')
    const rect = await dial.boundingBox()
    expect(rect).not.toBeNull()
    await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + rect!.height / 2)
    await page.mouse.down()
    await page.mouse.move(rect!.x + rect!.width / 2 + 60, rect!.y + rect!.height / 2, {
      steps: 3,
    })
    await page.mouse.up()
    await expect
      .poll(() => page.evaluate(() => document.activeElement === document.body))
      .toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('fades and scales the dial when switching between hour and minute views', async ({
    page,
  }) => {
    await page.goto('/components/time-picker')
    await page.getByRole('button', { name: /Reminder time/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await dialog.locator('.yam3x-time-picker__selector[aria-label="Minute"]').click()
    await expect
      .poll(() =>
        dialog.locator('.yam3x-time-picker__dial').evaluate((element) =>
          element.getAnimations().some((animation) => {
            const effect = animation.effect as KeyframeEffect | null
            return effect
              ?.getKeyframes()
              .some((frame) => frame.opacity === '0' || frame.opacity === 0)
          }),
        ),
      )
      .toBe(true)
  })

  test('supports a disabled trigger and hidden mode toggle', async ({ page }) => {
    await page.goto('/components/time-picker')
    const trigger = page.getByRole('button', { name: /Reminder time/ })
    await page.getByLabel('Disabled trigger').check()
    await expect(trigger).toBeDisabled()
    await trigger.click({ force: true })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByLabel('Disabled trigger').uncheck()
    await page.getByLabel('Hide mode toggle').check()
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Reminder time' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Enter time manually' })).toHaveCount(0)
    await page.keyboard.press('Escape')
  })

  test('inline scroll period and mode toggle keep 48px hit areas', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/components/time-picker')
    await selectM3Option(page, page.getByLabel('Time format'), '12')
    const composition = page.locator('details.time-picker-example__composition')
    await composition.locator('summary').click()
    const scroll = composition.locator('.yam3x-time-picker__surface--inline.is-scroll-mode')
    await scroll.scrollIntoViewIfNeeded()
    const am = scroll.getByRole('radio', { name: 'AM' })
    const toggle = scroll.getByRole('button', { name: 'Enter time manually' })
    for (const locator of [am, toggle]) {
      const box = await locator.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBe(40)
      expect(box!.height).toBe(40)
      const hit = await locator.evaluate((element) => {
        const rect = element.getBoundingClientRect()
        const target = document.elementFromPoint(rect.left - 3, rect.top + rect.height / 2)
        return target === element || element.contains(target)
      })
      expect(hit).toBe(true)
    }
  })
})
