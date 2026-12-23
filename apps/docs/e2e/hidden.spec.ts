import { expect, test } from '@playwright/test'

test('component roots honor the native hidden attribute', async ({ page }) => {
  const cases = [
    ['/components/button', '.yam3x-button'],
    ['/components/card', '.yam3x-card'],
    ['/components/chips', '.yam3x-filter-chip-shell'],
    ['/components/segmented-button', '.yam3x-segmented-button'],
    ['/components/navigation-drawer', '.yam3x-navigation-drawer-root'],
    ['/components/split-button', '.yam3x-split-button'],
    ['/components/number-field', '.yam3x-number-field'],
  ] as const
  for (const [route, selector] of cases) {
    await page.goto(route)
    const element = page.locator(selector).first()
    await expect(element).toBeVisible()
    await element.evaluate((target) => target.setAttribute('hidden', ''))
    await expect(element).toHaveCSS('display', 'none')
  }
})
