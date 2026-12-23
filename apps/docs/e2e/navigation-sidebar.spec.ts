import { expect, test } from '@playwright/test'
import { selectM3Option } from './test-utils'

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/components/navigation-sidebar')
})

test('basic sidebar exposes expanded row geometry, current path, and badge semantics', async ({
  page,
}) => {
  // navigation-sidebar.geometry.expanded
  // navigation-sidebar.state.indicator
  // navigation-sidebar.appearance.roles
  const basic = page.locator('.sidebar-basic .yam3x-navigation-sidebar')
  await expect(basic).toBeVisible()
  await expect(basic).toHaveCSS('width', '280px')
  const nav = basic.getByRole('navigation', { name: 'Main navigation' })
  await expect(nav).toBeVisible()

  const reports = nav.getByRole('button', { name: 'Reports' })
  await expect(reports).toHaveAttribute('aria-expanded', 'true')
  const traffic = nav.getByRole('link', { name: 'Traffic' })
  await expect(traffic).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: 'Overview' })).not.toHaveAttribute(
    'aria-current',
    'page',
  )

  const geometry = await basic.evaluate((root) => {
    const surface = root.querySelector('.yam3x-navigation-sidebar__surface')!
    const nav = root.querySelector('.yam3x-navigation-sidebar__nav')!
    const overview = root.querySelector(
      '.yam3x-navigation-sidebar__item[data-value="overview"] > .yam3x-navigation-sidebar__control',
    )!
    const trafficItem = root.querySelector('.yam3x-navigation-sidebar__item[data-value="traffic"]')!
    const traffic = trafficItem.querySelector('.yam3x-navigation-sidebar__control')!
    const indicator = traffic.querySelector('.yam3x-navigation-sidebar__indicator')!
    const icon = traffic.querySelector('.yam3x-navigation-sidebar__icon')!
    const sectionLabel = root.querySelector('.yam3x-navigation-sidebar__section-label')!
    const surfaceStyle = getComputedStyle(surface)
    const navStyle = getComputedStyle(nav)
    const overviewStyle = getComputedStyle(overview)
    const trafficStyle = getComputedStyle(traffic)
    const labelStyle = getComputedStyle(sectionLabel)
    const probeColor = (name: string) => {
      const probe = document.createElement('span')
      probe.style.backgroundColor = `var(${name})`
      root.append(probe)
      const color = getComputedStyle(probe).backgroundColor
      probe.remove()
      return color
    }
    return {
      rowWidth: Math.round(overview.getBoundingClientRect().width),
      topHeight: Math.round(overview.getBoundingClientRect().height),
      nestedHeight: Math.round(traffic.getBoundingClientRect().height),
      nestedPadding: trafficStyle.paddingInlineStart,
      indicatorHeight: Math.round(indicator.getBoundingClientRect().height),
      indicatorWidth: Math.round(indicator.getBoundingClientRect().width),
      iconSize: Math.round(icon.getBoundingClientRect().width),
      navPadding: navStyle.paddingLeft,
      surfaceBackground: surfaceStyle.backgroundColor,
      surfaceColorRole: probeColor('--md-sys-color-surface'),
      rowRadius: trafficStyle.borderRadius,
      overviewColor: overviewStyle.color,
      reportsColor: getComputedStyle(
        root.querySelector(
          '.yam3x-navigation-sidebar__item[data-value="reports"] > .yam3x-navigation-sidebar__control',
        )!,
      ).color,
      onSurface: probeColor('--md-sys-color-on-surface'),
      onSurfaceVariant: probeColor('--md-sys-color-on-surface-variant'),
      sectionFontSize: labelStyle.fontSize,
      sectionFontWeight: labelStyle.fontWeight,
      surfaceDivider: getComputedStyle(surface, '::after').width,
    }
  })
  expect(geometry.rowWidth).toBe(256)
  expect(geometry.topHeight).toBe(56)
  expect(geometry.nestedHeight).toBe(48)
  expect(geometry.nestedPadding).toBe('32px')
  expect(geometry.indicatorHeight).toBe(48)
  expect(geometry.indicatorWidth).toBe(256)
  expect(geometry.iconSize).toBe(20)
  expect(geometry.navPadding).toBe('12px')
  expect(geometry.surfaceBackground).toBe(geometry.surfaceColorRole)
  expect(geometry.rowRadius).toMatch(/9999px|999px/)
  expect(geometry.reportsColor).toBe(geometry.onSurface)
  expect(geometry.overviewColor).toBe(geometry.onSurfaceVariant)
  expect(geometry.sectionFontSize).toBe('14px')
  expect(geometry.sectionFontWeight).toBe('500')
  expect(geometry.surfaceDivider).toBe('1px')

  const approvals = nav.getByRole('link', { name: 'Approvals' })
  const describedBy = await approvals.getAttribute('aria-describedby')
  expect(describedBy).toBeTruthy()
  await expect(page.locator(`#${describedBy}`)).toHaveText('3 pending approvals')
  await expect(approvals.locator('.yam3x-navigation-sidebar__badge')).toHaveText('3')
})

test('keyboard navigation expands branches, moves to parents, and activates links with Space', async ({
  page,
}) => {
  // navigation-sidebar.keyboard.navigation
  const basic = page.locator('.sidebar-basic .yam3x-navigation-sidebar')
  const nav = basic.getByRole('navigation', { name: 'Main navigation' })
  const overview = nav.getByRole('link', { name: 'Overview' })
  const projects = nav.getByRole('link', { name: 'Projects' })
  const reports = nav.getByRole('button', { name: 'Reports' })
  const traffic = nav.getByRole('link', { name: 'Traffic' })

  await overview.focus()
  await page.keyboard.press('ArrowDown')
  await expect(projects).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(reports).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(reports).toHaveAttribute('aria-expanded', 'false')
  await expect(traffic).toBeHidden()
  await page.keyboard.press('ArrowRight')
  await expect(reports).toHaveAttribute('aria-expanded', 'true')
  await expect(traffic).toBeVisible()

  await traffic.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(reports).toBeFocused()

  await overview.focus()
  await page.keyboard.press('Space')
  await expect(page.locator('.sidebar-basic__content strong')).toHaveText('Current page: Overview')
  await expect(overview).toHaveAttribute('aria-current', 'page')
  await expect(traffic).not.toHaveAttribute('aria-current', 'page')
  await page.keyboard.press('r')
  await expect(reports).toBeFocused()
})

test('collapsed rail geometry, labels, and Menu branch flyout remain usable', async ({ page }) => {
  // navigation-sidebar.geometry.collapsed
  const sidebar = page.locator('#navigation-sidebar-demo')
  const mode = page.getByRole('combobox', { name: 'Navigation sidebar mode' })
  await selectM3Option(page, mode, 'collapsed')
  await expect(sidebar).toHaveClass(/yam3x-navigation-sidebar--collapsed/)
  await expect(sidebar).toHaveCSS('width', '96px')
  const nav = sidebar.getByRole('navigation', { name: 'Admin navigation' })
  const reports = nav.getByRole('button', { name: 'Reports' })
  await expect(reports).toHaveAttribute('aria-expanded', 'false')

  const geometry = await sidebar.evaluate((root) => {
    const nav = root.querySelector('.yam3x-navigation-sidebar__nav')!
    const indicator = root.querySelector(
      '.yam3x-navigation-sidebar__item[data-value="reports"] .yam3x-navigation-sidebar__indicator',
    )!
    const control = root.querySelector(
      '.yam3x-navigation-sidebar__item[data-value="reports"] > .yam3x-navigation-sidebar__branch-menu .yam3x-navigation-sidebar__control',
    )!
    const label = control.querySelector('.yam3x-navigation-sidebar__label')!
    const icon = control.querySelector('.yam3x-navigation-sidebar__icon')!
    const sectionLabel = root.querySelector('.yam3x-navigation-sidebar__section-label')!
    const header = root.querySelector('.yam3x-navigation-sidebar__header')!
    const navStyle = getComputedStyle(nav)
    const style = getComputedStyle(control)
    return {
      height: Math.round(control.getBoundingClientRect().height),
      width: Math.round(control.getBoundingClientRect().width),
      headerPaddingTop: getComputedStyle(header).paddingTop,
      indicatorWidth: Math.round(indicator.getBoundingClientRect().width),
      indicatorHeight: Math.round(indicator.getBoundingClientRect().height),
      iconHeight: Math.round(icon.getBoundingClientRect().height),
      labelFontSize: getComputedStyle(label).fontSize,
      labelTextAlign: getComputedStyle(label).textAlign,
      paddingInline: style.paddingLeft,
      navPadding: navStyle.paddingLeft,
      scrollbarWidth: navStyle.scrollbarWidth,
      sectionClip: getComputedStyle(sectionLabel).clipPath,
    }
  })
  expect(geometry.height).toBe(64)
  expect(geometry.width).toBe(56)
  expect(geometry.headerPaddingTop).toBe('16px')
  expect(geometry.indicatorWidth).toBe(56)
  expect(geometry.indicatorHeight).toBe(32)
  expect(geometry.iconHeight).toBe(32)
  expect(geometry.labelFontSize).toBe('12px')
  expect(geometry.labelTextAlign).toBe('center')
  expect(geometry.paddingInline).toBe('0px')
  expect(geometry.navPadding).toBe('20px')
  expect(geometry.scrollbarWidth).toBe('auto')
  expect(geometry.sectionClip).not.toBe('none')

  await page.evaluate(() => {
    document.documentElement.style.setProperty('--md-sys-spacing-16', '24px')
    document.documentElement.style.setProperty('--md-sys-spacing-20', '28px')
  })
  await expect(sidebar.locator('.yam3x-navigation-sidebar__header')).toHaveCSS(
    'padding-top',
    '24px',
  )
  await expect(nav).toHaveCSS('padding-left', '28px')
  await page.evaluate(() => {
    document.documentElement.style.removeProperty('--md-sys-spacing-16')
    document.documentElement.style.removeProperty('--md-sys-spacing-20')
  })

  await expect(sidebar.locator('.sidebar-demo__brand-text')).toHaveCount(0)
  await expect(sidebar.locator('.sidebar-demo__user')).toHaveCount(0)

  await reports.click()
  const menu = page.getByRole('menu', { name: 'Reports' })
  await expect(menu).toBeVisible()
  const trafficItem = menu.getByRole('menuitem', { name: 'Traffic' })
  await expect(trafficItem).toBeVisible()
  await expect(trafficItem).toHaveAttribute('aria-current', 'page')
  const trafficDescription = await trafficItem.getAttribute('aria-describedby')
  expect(trafficDescription).toBeTruthy()
  await expect(page.locator(`#${trafficDescription}`)).toHaveText('2 live alerts')
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(reports).toBeFocused()

  await reports.click()
  await page
    .getByRole('menu', { name: 'Reports' })
    .getByRole('menuitem', { name: 'Retention' })
    .click()
  await expect(page.getByTestId('navigation-sidebar-current')).toHaveText('Retention')
  await expect(page.getByRole('menu', { name: 'Reports' })).toBeHidden()
  await expect(nav.getByRole('button', { name: 'Reports' })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
})

test('auto mode measures the shell width, preserves manual collapse, and restores overlay focus', async ({
  page,
}) => {
  // navigation-sidebar.adaptive.auto
  // navigation-sidebar.adaptive.state
  // navigation-sidebar.overlay.modal
  const sidebar = page.locator('#navigation-sidebar-demo')
  const width = page.getByRole('combobox', { name: 'Navigation sidebar container width' })

  await expect(sidebar).not.toHaveClass(/yam3x-navigation-sidebar--collapsed/)
  await expect(sidebar).not.toHaveClass(/yam3x-navigation-sidebar--overlay/)
  await expect(sidebar).toHaveCSS('width', '280px')
  await expect(sidebar.locator('.sidebar-demo__brand-text')).toHaveText('Atlas Admin')
  await expect(sidebar.locator('.sidebar-demo__user')).toHaveText('Maya Chen')

  await selectM3Option(page, width, '720')
  await expect(sidebar).toHaveClass(/yam3x-navigation-sidebar--collapsed/)
  await expect(sidebar).toHaveCSS('width', '96px')
  await selectM3Option(page, width, '520')
  await expect(sidebar).toHaveClass(/yam3x-navigation-sidebar--overlay/)
  await expect(sidebar).not.toHaveClass(/yam3x-navigation-sidebar--overlay-open/)
  const surface = sidebar.locator('.yam3x-navigation-sidebar__surface')
  await expect(surface).toHaveAttribute('inert', '')

  const open = page.getByRole('button', { name: 'Open navigation' })
  await expect(open).toBeVisible()
  await open.focus()
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Admin navigation' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAttribute('aria-modal', 'true')
  await expect(surface).not.toHaveAttribute('inert', '')
  await expect(dialog.getByRole('link', { name: 'Traffic' })).toBeFocused()
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  const frame = page.locator('.sidebar-demo__frame')
  const frameBox = (await frame.boundingBox())!
  const overlayRootBox = (await sidebar.boundingBox())!
  expect(overlayRootBox.x).toBeGreaterThanOrEqual(frameBox.x)
  expect(overlayRootBox.y).toBeGreaterThanOrEqual(frameBox.y)
  expect(overlayRootBox.x + overlayRootBox.width).toBeLessThanOrEqual(frameBox.x + frameBox.width)
  expect(overlayRootBox.y + overlayRootBox.height).toBeLessThanOrEqual(frameBox.y + frameBox.height)
  await expect
    .poll(async () => {
      const rect = await dialog.boundingBox()
      return rect ? Math.round(rect.x) : -1
    })
    .toBe(Math.round(overlayRootBox.x))
  const overlayDialogBox = (await dialog.boundingBox())!
  expect(overlayDialogBox.y).toBeCloseTo(overlayRootBox.y, 0)
  expect(overlayDialogBox.height).toBeCloseTo(overlayRootBox.height, 0)
  const overlayGeometry = await surface.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    const probe = document.createElement('span')
    probe.style.backgroundColor = 'var(--md-sys-color-surface-container)'
    element.parentElement?.append(probe)
    const containerColor = getComputedStyle(probe).backgroundColor
    probe.remove()
    return {
      width: Math.round(rect.width),
      radius: style.borderTopRightRadius,
      shadow: style.boxShadow,
      background: style.backgroundColor,
      containerColor,
    }
  })
  expect(overlayGeometry.width).toBe(280)
  expect(overlayGeometry.radius).toBe('16px')
  expect(overlayGeometry.shadow).not.toBe('none')
  expect(overlayGeometry.background).toBe(overlayGeometry.containerColor)

  const preferences = dialog.getByRole('link', { name: 'Preferences' })
  await preferences.focus()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Close navigation' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(preferences).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(open).toBeFocused()
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('')

  await open.click()
  const reopened = page.getByRole('dialog', { name: 'Admin navigation' })
  await expect(reopened).toBeVisible()
  await reopened.getByRole('link', { name: 'Retention' }).click()
  await expect(page.getByTestId('navigation-sidebar-current')).toHaveText('Retention')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(open).toBeFocused()

  await selectM3Option(page, width, '900')
  await expect(sidebar).not.toHaveClass(/yam3x-navigation-sidebar--overlay/)
  await expect(sidebar).not.toHaveClass(/yam3x-navigation-sidebar--collapsed/)
  await sidebar.getByRole('button', { name: 'Collapse navigation' }).click()
  await expect(sidebar).toHaveClass(/yam3x-navigation-sidebar--collapsed/)
  await selectM3Option(page, width, '720')
  await selectM3Option(page, width, '900')
  await expect(sidebar).toHaveClass(/yam3x-navigation-sidebar--collapsed/)
})

test('focused top-level branch survives desktop presentation changes', async ({ page }) => {
  // navigation-sidebar.focus.recovery
  const sidebar = page.locator('#navigation-sidebar-demo')
  const frame = page.locator('.sidebar-demo__frame')
  const nav = sidebar.getByRole('navigation', { name: 'Admin navigation' })
  const reports = nav.getByRole('button', { name: 'Reports' })
  await reports.focus()
  await frame.evaluate((element) => {
    ;(element as HTMLElement).style.width = '720px'
  })
  await expect(sidebar).toHaveClass(/yam3x-navigation-sidebar--collapsed/)
  await expect(nav.getByRole('button', { name: 'Reports' })).toBeFocused()
  await frame.evaluate((element) => {
    ;(element as HTMLElement).style.width = '900px'
  })
  await expect(sidebar).not.toHaveClass(/yam3x-navigation-sidebar--collapsed/)
  await expect(nav.getByRole('button', { name: 'Reports' })).toBeFocused()
})

test('collapsed branch menu does not keep a second filled highlight while another destination is current', async ({
  page,
}) => {
  // navigation-sidebar.appearance.roles
  const sidebar = page.locator('#navigation-sidebar-demo')
  await selectM3Option(
    page,
    page.getByRole('combobox', { name: 'Navigation sidebar mode' }),
    'collapsed',
  )
  const nav = sidebar.getByRole('navigation', { name: 'Admin navigation' })
  await nav.getByRole('link', { name: 'Projects' }).click()
  await expect(nav.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page')
  const projectsLayer = await nav.getByRole('link', { name: 'Projects' }).evaluate((control) => {
    const style = getComputedStyle(control, '::after')
    return {
      width: style.width,
      height: style.height,
      top: style.top,
      borderRadius: style.borderRadius,
    }
  })
  expect(projectsLayer).toEqual({
    width: '56px',
    height: '32px',
    top: '6px',
    borderRadius: '9999px',
  })
  await expect(sidebar.locator('.yam3x-navigation-sidebar__item--indicator')).toHaveCount(1)
  await expect(sidebar.locator('.yam3x-navigation-sidebar__item--indicator')).toHaveAttribute(
    'data-value',
    'projects',
  )

  await nav.evaluate((element) => {
    ;(element as HTMLElement).style.setProperty('padding-inline', '25px')
  })
  const alignment = await nav.getByRole('link', { name: 'Projects' }).evaluate((control) => {
    const icon = control.querySelector<HTMLElement>('.yam3x-navigation-sidebar__icon')!
    const indicator = control.querySelector<HTMLElement>('.yam3x-navigation-sidebar__indicator')!
    const iconRect = icon.getBoundingClientRect()
    const indicatorRect = indicator.getBoundingClientRect()
    const indicatorStyle = getComputedStyle(indicator)
    const afterStyle = getComputedStyle(control, '::after')
    return {
      controlWidth: control.getBoundingClientRect().width,
      iconCenter: iconRect.left + iconRect.width / 2,
      indicatorCenter: indicatorRect.left + indicatorRect.width / 2,
      indicatorLeft: indicatorStyle.left,
      indicatorTransform: indicatorStyle.transform,
      afterLeft: afterStyle.left,
      afterTransform: afterStyle.transform,
      afterWidth: afterStyle.width,
      afterHeight: afterStyle.height,
    }
  })
  expect(alignment.controlWidth).toBe(46)
  expect(Math.abs(alignment.iconCenter - alignment.indicatorCenter)).toBeLessThanOrEqual(0.5)
  expect(alignment.afterLeft).toBe(alignment.indicatorLeft)
  expect(alignment.afterTransform).toBe(alignment.indicatorTransform)
  expect(alignment.afterWidth).toBe('56px')
  expect(alignment.afterHeight).toBe('32px')
  await nav.evaluate((element) => {
    ;(element as HTMLElement).style.removeProperty('padding-inline')
  })

  const reports = nav.getByRole('button', { name: 'Reports' })
  await reports.click()
  await expect(page.getByRole('menu', { name: 'Reports' })).toBeVisible()
  await expect(reports).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(() => reports.evaluate((element) => element.matches(':hover'))).toBe(true)
  await expect
    .poll(() => reports.evaluate((element) => getComputedStyle(element, '::after').opacity))
    .toBe('0')
  await expect(sidebar.locator('.yam3x-navigation-sidebar__item--indicator')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu', { name: 'Reports' })).toBeHidden()
})

test('RTL mirrors layout and overlay edge while text scaling and forced colors stay usable', async ({
  page,
}) => {
  // navigation-sidebar.rtl.mirror
  // navigation-sidebar.text.scaling
  // navigation-sidebar.motion.reduced
  const frame = page.locator('.sidebar-demo__frame')
  const sidebar = page.locator('#navigation-sidebar-demo')
  await page.getByRole('checkbox', { name: 'Right-to-left (RTL)' }).check()
  await expect(frame).toHaveAttribute('dir', 'rtl')
  const layout = await frame.evaluate((element) => {
    const frameRect = element.getBoundingClientRect()
    const sidebarRect = element.querySelector('.yam3x-navigation-sidebar')!.getBoundingClientRect()
    return {
      frameLeft: frameRect.left,
      frameRight: frameRect.right,
      sidebarLeft: sidebarRect.left,
      sidebarRight: sidebarRect.right,
    }
  })
  expect(layout.frameRight - layout.sidebarRight).toBeCloseTo(1, 0)
  expect(layout.sidebarLeft).toBeGreaterThan(layout.frameLeft)

  await selectM3Option(
    page,
    page.getByRole('combobox', { name: 'Navigation sidebar mode' }),
    'overlay',
  )
  await page.getByRole('button', { name: 'Open navigation' }).click()
  const dialog = page.getByRole('dialog', { name: 'Admin navigation' })
  const overlayRootBox = (await sidebar.boundingBox())!
  const frameBox = (await page.locator('.sidebar-demo__frame').boundingBox())!
  expect(overlayRootBox.x).toBeGreaterThanOrEqual(frameBox.x)
  expect(overlayRootBox.x + overlayRootBox.width).toBeLessThanOrEqual(frameBox.x + frameBox.width)
  await expect
    .poll(async () => {
      const rect = await dialog.boundingBox()
      return rect ? Math.round(rect.x + rect.width) : -1
    })
    .toBe(Math.round(overlayRootBox.x + overlayRootBox.width))
  const box = (await dialog.boundingBox())!
  expect(box.x).toBeGreaterThan(frameBox.x)
  await expect(dialog).toHaveCSS('border-top-left-radius', '16px')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByRole('checkbox', { name: 'Right-to-left (RTL)' }).uncheck()
  await selectM3Option(
    page,
    page.getByRole('combobox', { name: 'Navigation sidebar mode' }),
    'collapsed',
  )
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  const reports = sidebar.getByRole('button', { name: 'Reports' })
  const reportLabel = reports.locator('.yam3x-navigation-sidebar__label')
  await expect(reportLabel).toHaveCSS('font-size', '24px')
  const scaled = await reports.evaluate((control) => {
    const label = control.querySelector('.yam3x-navigation-sidebar__label')!
    return {
      height: control.getBoundingClientRect().height,
      whiteSpace: getComputedStyle(label).whiteSpace,
      scrollWidth: label.scrollWidth,
      clientWidth: label.clientWidth,
    }
  })
  expect(scaled.height).toBeGreaterThan(64)
  expect(scaled.whiteSpace).not.toBe('nowrap')
  expect(scaled.scrollWidth).toBeLessThanOrEqual(scaled.clientWidth + 1)

  const indicatorMotion = await sidebar
    .locator('.yam3x-navigation-sidebar__item--indicator .yam3x-navigation-sidebar__indicator')
    .evaluate((indicator) => getComputedStyle(indicator).transitionProperty)
  expect(indicatorMotion).toContain('clip-path')
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
  const motion = await sidebar.evaluate((root) => {
    const control = root.querySelector('.yam3x-navigation-sidebar__control')!
    const indicator = root.querySelector(
      '.yam3x-navigation-sidebar__item--indicator .yam3x-navigation-sidebar__indicator',
    )!
    const surface = root.querySelector('.yam3x-navigation-sidebar__surface')!
    return {
      root: getComputedStyle(root).transitionDuration,
      indicator: getComputedStyle(indicator).transitionDuration,
      indicatorBorder: getComputedStyle(indicator).borderTopStyle,
      indicatorBorderWidth: getComputedStyle(indicator).borderTopWidth,
      surfaceBackground: getComputedStyle(surface).backgroundColor,
      controlTransition: getComputedStyle(control).transitionDuration,
    }
  })
  expect(Number.parseFloat(motion.root)).toBeLessThanOrEqual(0.00001)
  expect(Number.parseFloat(motion.indicator)).toBeLessThanOrEqual(0.00001)
  expect(motion.indicatorBorder).toBe('solid')
  expect(motion.indicatorBorderWidth).toBe('2px')
  expect(Number.parseFloat(motion.controlTransition)).toBeLessThanOrEqual(0.00001)
  await selectM3Option(
    page,
    page.getByRole('combobox', { name: 'Navigation sidebar mode' }),
    'overlay',
  )
  const overlayMotion = await sidebar.evaluate((root) => ({
    surface: getComputedStyle(root.querySelector('.yam3x-navigation-sidebar__surface')!)
      .transitionDuration,
    scrim: getComputedStyle(root.querySelector('.yam3x-navigation-sidebar__scrim')!)
      .transitionDuration,
  }))
  expect(Number.parseFloat(overlayMotion.surface)).toBeLessThanOrEqual(0.00001)
  expect(Number.parseFloat(overlayMotion.scrim)).toBeLessThanOrEqual(0.00001)
})
