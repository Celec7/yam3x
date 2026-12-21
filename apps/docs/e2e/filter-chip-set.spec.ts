import { expect, test } from '@playwright/test'

test('single filter radiogroup separates focus from selection and toggles its selected value', async ({
  page,
}) => {
  await page.goto('/components/chips')
  const group = page.getByRole('radiogroup', { name: 'Primary topic' })
  await expect(page.getByRole('heading', { name: 'Primary topic', exact: true })).toBeVisible()
  await expect(group).toHaveAttribute('aria-labelledby', 'filter-primary-label')
  await expect(group).toHaveAttribute('aria-orientation', 'horizontal')
  const design = group.getByRole('radio', { name: 'Design' })
  const engineering = group.getByRole('radio', { name: 'Engineering' })

  await expect(design).toHaveAttribute('aria-checked', 'true')
  await expect(design).toHaveAttribute('tabindex', '0')
  await design.focus()
  await page.keyboard.press('ArrowRight')
  await expect(engineering).toBeFocused()
  await expect(engineering).toHaveAttribute('aria-checked', 'false')
  await expect(design).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('Space')
  await expect(engineering).toHaveAttribute('aria-checked', 'true')
  await expect(design).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText(/Single selection: \s*engineering/)).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(engineering).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText(/Single selection: \s*$/)).toBeVisible()

  await page.locator('html').evaluate((element) => {
    ;(element as HTMLElement).dir = 'rtl'
  })
  await engineering.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(group.getByRole('radio', { name: 'Research' })).toBeFocused()
})

test('multiple filter group keeps choices independent', async ({ page }) => {
  await page.goto('/components/chips')
  const group = page.getByRole('toolbar', { name: 'More topics' })
  const design = group.getByRole('button', { name: 'Design' })
  const engineering = group.getByRole('button', { name: 'Engineering' })

  await expect(design).toHaveAttribute('aria-pressed', 'true')
  await expect(engineering).toHaveAttribute('aria-pressed', 'false')
  await engineering.click()
  await expect(design).toHaveAttribute('aria-pressed', 'true')
  await expect(engineering).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(/Multiple selections: \s*design, engineering/)).toBeVisible()
  await design.click()
  await expect(design).toHaveAttribute('aria-pressed', 'false')
  await expect(engineering).toHaveAttribute('aria-pressed', 'true')
})

test('filter chips map selected, unselected, and focus styles to System roles', async ({
  page,
}) => {
  await page.goto('/components/chips')
  const group = page.getByRole('radiogroup', { name: 'Primary topic' })
  const selected = group.getByRole('radio', { name: 'Design' })
  const unselected = group.getByRole('radio', { name: 'Engineering' })
  const selectedShell = selected.locator('xpath=..')
  const unselectedShell = unselected.locator('xpath=..')

  const selectedStyles = await selectedShell.evaluate((element) => {
    const chip = element.querySelector<HTMLElement>('.yam3x-filter-chip')!
    const resolveColor = (token: string) => {
      const probe = document.createElement('span')
      probe.style.color = `var(${token})`
      element.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    }
    const style = getComputedStyle(element)
    return {
      background: style.backgroundColor,
      foreground: getComputedStyle(chip).color,
      systemBackground: resolveColor('--md-sys-color-secondary-container'),
      systemForeground: resolveColor('--md-sys-color-on-secondary-container'),
      height: element.getBoundingClientRect().height,
      radius: style.borderTopLeftRadius,
    }
  })
  expect(selectedStyles.background).toBe(selectedStyles.systemBackground)
  expect(selectedStyles.foreground).toBe(selectedStyles.systemForeground)
  expect(selectedStyles.height).toBeCloseTo(32, 1)
  expect(selectedStyles.radius).toBe('9999px')
  const iconAlignment = await selected.evaluate((element) => {
    const leading = element.querySelector<HTMLElement>('.yam3x-filter-chip__leading')!
    const label = element.querySelector<HTMLElement>('.yam3x-filter-chip__label')!
    const leadingBox = leading.getBoundingClientRect()
    const labelBox = label.getBoundingClientRect()
    return {
      centerDelta: Math.abs(
        leadingBox.top + leadingBox.height / 2 - (labelBox.top + labelBox.height / 2),
      ),
      gap: labelBox.left - leadingBox.right,
    }
  })
  expect(iconAlignment.centerDelta).toBeLessThanOrEqual(0.5)
  expect(iconAlignment.gap).toBeCloseTo(4, 0)

  const unselectedStyles = await unselectedShell.evaluate((element) => {
    const chip = element.querySelector<HTMLElement>('.yam3x-filter-chip')!
    const probe = document.createElement('span')
    probe.style.color = 'var(--md-sys-color-on-surface-variant)'
    element.append(probe)
    const systemForeground = getComputedStyle(probe).color
    probe.remove()
    return {
      foreground: getComputedStyle(chip).color,
      systemForeground,
      outlineWidth: getComputedStyle(element).borderTopWidth,
      radius: getComputedStyle(element).borderTopLeftRadius,
    }
  })
  expect(unselectedStyles.foreground).toBe(unselectedStyles.systemForeground)
  expect(unselectedStyles.outlineWidth).toBe('1px')
  expect(unselectedStyles.radius).toBe('12px')

  await unselected.focus()
  const focusStyles = await unselected.evaluate((element) => {
    const probe = document.createElement('span')
    probe.style.color = 'var(--md-sys-color-secondary)'
    element.append(probe)
    const systemFocusColor = getComputedStyle(probe).color
    probe.remove()
    const style = getComputedStyle(element)
    return {
      color: style.outlineColor,
      systemColor: systemFocusColor,
      width: style.outlineWidth,
      offset: style.outlineOffset,
    }
  })
  expect(focusStyles.color).toBe(focusStyles.systemColor)
  expect(focusStyles.width).toBe('3px')
  expect(focusStyles.offset).toBe('2px')

  const disabled = page.locator('.yam3x-filter-chip:disabled').first()
  const disabledShell = disabled.locator('xpath=..')
  const disabledStyles = await disabledShell.evaluate((element) => {
    const chip = element.querySelector<HTMLElement>('.yam3x-filter-chip')!
    const probe = document.createElement('span')
    probe.style.color = 'color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent)'
    probe.style.borderColor = 'color-mix(in srgb, var(--md-sys-color-on-surface) 10%, transparent)'
    element.append(probe)
    const systemDisabledLabel = getComputedStyle(probe).color
    const systemDisabledOutline = getComputedStyle(probe).borderTopColor
    probe.remove()
    const style = getComputedStyle(element)
    return {
      background: style.backgroundColor,
      foreground: getComputedStyle(chip).color,
      systemForeground: systemDisabledLabel,
      outline: style.borderTopColor,
      systemOutline: systemDisabledOutline,
    }
  })
  expect(disabledStyles.background).toBe('rgba(0, 0, 0, 0)')
  expect(disabledStyles.foreground).toBe(disabledStyles.systemForeground)
  expect(disabledStyles.outline).toBe(disabledStyles.systemOutline)
})

test('keeps filter chip selection visible in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/components/chips')
  const group = page.getByRole('radiogroup', { name: 'Primary topic' })
  const selected = group.getByRole('radio', { name: 'Design' })
  const unselected = group.getByRole('radio', { name: 'Engineering' })
  const selectedShell = selected.locator('xpath=..')
  const unselectedShell = unselected.locator('xpath=..')
  const selectedStyles = await selectedShell.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      background: style.backgroundColor,
      color: style.color,
      border: style.borderTopColor,
      forced: style.forcedColorAdjust,
    }
  })
  const unselectedStyles = await unselectedShell.evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, color: style.color, border: style.borderTopColor }
  })
  expect(selectedStyles.forced).toBe('none')
  expect(selectedStyles.background).not.toBe(unselectedStyles.background)
  expect(selectedStyles.color).not.toBe(unselectedStyles.color)
  expect(selectedStyles.border).toBe(selectedStyles.background)
})

test('FilterChip trailing action integrates into one pill with non-overlapping targets', async ({
  page,
}) => {
  await page.goto('/components/chips')
  const shell = page.locator('.yam3x-filter-chip-shell--with-action')
  const chip = shell.locator('.yam3x-filter-chip')
  const action = page.getByRole('button', { name: 'More filter actions' })

  const dimensions = await shell.evaluate((element) => {
    const chip = element.querySelector<HTMLElement>('.yam3x-filter-chip')!
    const action = element.querySelector<HTMLElement>('.yam3x-filter-chip__action')!
    const shellRect = element.getBoundingClientRect()
    const chipRect = chip.getBoundingClientRect()
    const actionRect = action.getBoundingClientRect()
    const target = (rect: DOMRect) => {
      const width = Math.max(rect.width, 48)
      const center = rect.left + rect.width / 2
      return { left: center - width / 2, right: center + width / 2 }
    }
    return {
      shellHeight: shellRect.height,
      shellWidth: shellRect.width,
      chipHeight: chipRect.height,
      actionHeight: actionRect.height,
      actionWidth: actionRect.width,
      actionMarginBlock: getComputedStyle(action).marginBlock,
      touchTargetSize: getComputedStyle(action, '::before').width,
      chipTarget: target(chipRect),
      actionTarget: target(actionRect),
    }
  })

  expect(dimensions.shellHeight).toBeCloseTo(32, 1)
  expect(dimensions.chipHeight).toBeCloseTo(30, 1)
  expect(dimensions.actionHeight).toBeCloseTo(dimensions.chipHeight, 1)
  expect(dimensions.actionWidth).toBeCloseTo(48, 1)
  expect(dimensions.shellWidth).toBeGreaterThanOrEqual(88)
  expect(dimensions.actionMarginBlock).toBe('0px')
  expect(dimensions.touchTargetSize).toContain('48px')
  expect(dimensions.chipTarget.right).toBeLessThanOrEqual(dimensions.actionTarget.left + 0.5)

  await action.click()
  await expect(page.getByText(/Trailing actions opened:\s*1/)).toBeVisible()
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
})

test('FilterChipSet keeps wrapped and vertical gaps at 8px across density settings', async ({
  page,
}) => {
  await page.goto('/components/chips')
  const wrapped = page.getByRole('radiogroup', { name: 'Primary topic' })
  const vertical = page.getByRole('toolbar', { name: 'Vertical topics' })
  await wrapped.evaluate((element) => {
    ;(element as HTMLElement).style.maxWidth = '240px'
  })
  for (const scale of ['1', '0.875', '0.75']) {
    await wrapped.evaluate((element, value) => {
      const demoTheme = element.closest<HTMLElement>('.yam3x-doc-demo-theme')
      demoTheme?.style.setProperty('--md-sys-density-spacing-scale', value)
    }, scale)
    const wrappedGaps = await wrapped.evaluate((element) => {
      const row = element.querySelector<HTMLElement>('.yam3x-filter-chip-set__row')!
      const style = getComputedStyle(row)
      const chips = [...element.querySelectorAll<HTMLElement>('.yam3x-filter-chip')]
        .map((chip) => chip.getBoundingClientRect())
        .sort((a, b) => a.top - b.top)
      const rows = new Map<number, DOMRect[]>()
      for (const chip of chips) {
        const row = rows.get(chip.top) ?? []
        row.push(chip)
        rows.set(chip.top, row)
      }
      const rowBoxes = [...rows.values()].map((row) => ({
        top: row[0]!.top,
        bottom: Math.max(...row.map((chip) => chip.bottom)),
      }))
      return {
        rowGap: Number.parseFloat(style.rowGap),
        columnGap: Number.parseFloat(style.columnGap),
        rowBoxes,
      }
    })
    expect(wrappedGaps.rowGap).toBeGreaterThanOrEqual(8)
    expect(wrappedGaps.columnGap).toBeGreaterThanOrEqual(8)
    expect(wrappedGaps.rowBoxes.length).toBeGreaterThan(1)
    for (let index = 1; index < wrappedGaps.rowBoxes.length; index++) {
      expect(
        wrappedGaps.rowBoxes[index]!.top - wrappedGaps.rowBoxes[index - 1]!.bottom,
      ).toBeGreaterThanOrEqual(8)
    }

    const verticalGaps = await vertical.evaluate((element) => {
      const row = element.querySelector<HTMLElement>('.yam3x-filter-chip-set__row')!
      const style = getComputedStyle(row)
      const chips = [...element.querySelectorAll<HTMLElement>('.yam3x-filter-chip')].map((chip) =>
        chip.getBoundingClientRect(),
      )
      return {
        rowGap: Number.parseFloat(style.rowGap),
        columnGap: Number.parseFloat(style.columnGap),
        chips,
      }
    })
    expect(verticalGaps.rowGap).toBeGreaterThanOrEqual(8)
    expect(verticalGaps.columnGap).toBeGreaterThanOrEqual(8)
    for (let index = 1; index < verticalGaps.chips.length; index++) {
      expect(
        verticalGaps.chips[index]!.top - verticalGaps.chips[index - 1]!.bottom,
      ).toBeGreaterThanOrEqual(8)
    }
  }
})
