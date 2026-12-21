import { expect, test } from '@playwright/test'
import { selectM3Option } from './test-utils'

test.beforeEach(async ({ page }) => {
  await page.goto('/components/carousel')
})

test('all six carousel layouts render slides and use their documented snap defaults', async ({
  page,
}) => {
  const layout = page.getByRole('combobox', { name: 'Carousel layout' })
  const carousel = page.getByRole('group', { name: 'Featured places' })
  const track = carousel.locator('.yam3x-carousel__track')

  for (const value of [
    'multi-browse',
    'uncontained',
    'uncontained-multi-aspect-ratio',
    'hero',
    'center-aligned-hero',
  ]) {
    await selectM3Option(page, layout, value)
    await expect(carousel).toHaveClass(new RegExp(`yam3x-carousel--${value}`))
    await expect(carousel.locator('[data-carousel-index]')).toHaveCount(5)
    await expect(track).toHaveCSS(
      'scroll-snap-type',
      value.startsWith('uncontained') ? 'none' : 'x mandatory',
    )
    await expect(carousel.locator('[data-carousel-index]').first()).not.toHaveCSS('width', '0px')
  }
})

test('multi-browse adapts item roles across compact, medium, and wide containers', async ({
  page,
}) => {
  const carousel = page.getByRole('group', { name: 'Featured places' })
  const roles = async () =>
    carousel.locator('[data-carousel-index]').evaluateAll((items) =>
      items.slice(0, 5).map((item) => {
        const classes = [...item.classList]
        return (
          classes.find(
            (name) =>
              name.startsWith('yam3x-carousel__item--') &&
              name !== 'yam3x-carousel__item--disabled',
          ) ?? ''
        )
      }),
    )

  await page.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(roles)
    .toEqual([
      'yam3x-carousel__item--large',
      'yam3x-carousel__item--medium',
      'yam3x-carousel__item--small',
      'yam3x-carousel__item--large',
      'yam3x-carousel__item--medium',
    ])
  const compact = await carousel.evaluate((element) => {
    const track = element.querySelector<HTMLElement>('.yam3x-carousel__track')!
    const items = [...track.querySelectorAll<HTMLElement>('[data-carousel-index]')]
    const trackRect = track.getBoundingClientRect()
    return items
      .slice(0, 3)
      .map((item) => item.getBoundingClientRect().right <= trackRect.right + 1)
  })
  expect(compact).toEqual([true, true, true])

  await carousel.evaluate((element) => {
    ;(element as HTMLElement).style.width = '1200px'
    ;(element as HTMLElement).style.maxWidth = 'none'
  })
  await expect
    .poll(roles)
    .toEqual([
      'yam3x-carousel__item--large',
      'yam3x-carousel__item--medium',
      'yam3x-carousel__item--small',
      'yam3x-carousel__item--large',
      'yam3x-carousel__item--medium',
    ])
})

test('mouse drag scrolls the horizontal carousel without activating an item', async ({ page }) => {
  const carousel = page.getByRole('group', { name: 'Featured places' })
  const track = carousel.locator('.yam3x-carousel__track')
  await track.scrollIntoViewIfNeeded()
  const bounds = await track.boundingBox()
  expect(bounds).not.toBeNull()
  await page.mouse.move(bounds!.x + bounds!.width * 0.72, bounds!.y + bounds!.height / 2)
  await page.mouse.down()
  await page.mouse.move(bounds!.x + bounds!.width * 0.28, bounds!.y + bounds!.height / 2, {
    steps: 10,
  })
  await page.mouse.up()
  await expect.poll(() => track.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  await expect(page.locator('.carousel-demo__activation')).toHaveCount(0)

  await track.evaluate((element) => element.scrollTo({ left: element.scrollWidth * 0.6 }))
  await expect(carousel.getByRole('status')).toContainText('of 5')
  const city = carousel.locator('[data-carousel-index="2"]')
  await city.click()
  await expect(page.locator('.carousel-demo__activation')).toContainText('City at dusk')
})

test('carousel item colors and focus feedback follow Material component mappings', async ({
  page,
}) => {
  const carousel = page.getByRole('group', { name: 'Featured places' })
  const item = carousel.locator('[data-carousel-index="0"]')
  const modeSwitch = page.getByRole('switch')
  const html = page.locator('html')
  if (await html.evaluate((element) => element.classList.contains('dark'))) await modeSwitch.click()

  const matchesSurfaceRole = () =>
    page.evaluate(() => {
      const root = getComputedStyle(document.documentElement)
      const item = document.querySelector<HTMLElement>('.yam3x-carousel [data-carousel-index="0"]')!
      const hex = root.getPropertyValue('--md-sys-color-surface').trim().replace('#', '')
      const value = Number.parseInt(hex, 16)
      const surface = `rgb(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255})`
      return getComputedStyle(item).backgroundColor === surface
    })
  await expect.poll(matchesSurfaceRole).toBe(true)

  await page.getByRole('combobox', { name: 'Carousel layout' }).focus()
  await page.keyboard.press('Tab')
  await expect(item).toBeFocused()
  await expect(item).toHaveCSS('outline-width', '3px')
  await expect(item).toHaveCSS('outline-offset', '2px')
  await expect(item).toHaveCSS('outline-color', 'rgb(98, 92, 113)')
  await page.keyboard.press('ArrowRight')
  const focusedItem = carousel.locator('[data-carousel-index="1"]')
  await expect(focusedItem).toBeFocused()

  await item.hover()
  await expect
    .poll(() => item.evaluate((element) => getComputedStyle(element, '::after').opacity))
    .toBe('0.08')

  await modeSwitch.click()
  await expect(html).toHaveClass(/dark/)
  await expect.poll(matchesSurfaceRole).toBe(true)
})

test('full-screen is restricted by the demo to portrait compact and medium viewports', async ({
  page,
}) => {
  const layout = page.getByRole('combobox', { name: 'Carousel layout' })
  await page.setViewportSize({ width: 390, height: 844 })
  await layout.click()
  let fullScreen = page.getByRole('option', { name: 'Full-screen' })
  await expect(fullScreen).not.toHaveAttribute('aria-disabled', 'true')
  await fullScreen.click()
  const carousel = page.getByRole('group', { name: 'Featured places' })
  await expect(carousel).toHaveClass(/yam3x-carousel--full-screen/)
  await expect(carousel.locator('.yam3x-carousel__track')).toHaveCSS(
    'scroll-snap-type',
    'y mandatory',
  )
  const bounds = await carousel.boundingBox()
  expect(bounds).not.toBeNull()
  expect(bounds!.x).toBeLessThanOrEqual(1)
  expect(bounds!.width).toBeGreaterThanOrEqual(389)

  await page.setViewportSize({ width: 844, height: 390 })
  await layout.click()
  fullScreen = page.getByRole('option', { name: 'Full-screen' })
  await expect(fullScreen).toHaveAttribute('aria-disabled', 'true')
  await fullScreen.press('Escape')
  await expect(carousel).toHaveClass(/yam3x-carousel--hero/)
})

test('reduced motion disables smooth scrolling, parallax, and size expansion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const carousel = page.getByRole('group', { name: 'Featured places' })
  const track = carousel.locator('.yam3x-carousel__track')
  await expect(track).toHaveCSS('scroll-behavior', 'auto')
  const parallax = carousel.locator('[data-yam3x-carousel-parallax]').first()
  await expect(parallax).toHaveCSS('transform', 'none')
  const secondarySlide = carousel.locator('[data-carousel-index="1"]')
  await expect(secondarySlide).toHaveCSS('transform', 'none')
})

test('arrow keys move focus between slides and Browse all exposes every item', async ({ page }) => {
  const carousel = page.getByRole('group', { name: 'Featured places' })
  const first = carousel.locator('[data-carousel-index="0"]')
  const second = carousel.locator('[data-carousel-index="1"]')
  await expect(carousel.getByRole('status')).toHaveText('')
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(second).toBeFocused()
  await expect(page.getByText('Current: Garden')).toBeVisible()

  await page.getByRole('button', { name: 'Browse all' }).click()
  const allPlaces = page.getByRole('region', { name: 'All places' })
  await expect(allPlaces.getByText('Coastline')).toBeVisible()
  await expect(allPlaces.getByText('Desert')).toBeVisible()
})

test('slot content remains bounded at 200% text scaling', async ({ page }) => {
  const carousel = page.getByRole('group', { name: 'Featured places' })
  const item = carousel.locator('[data-carousel-index="0"]')
  const before = await item.boundingBox()
  expect(before).not.toBeNull()
  await item.locator('.yam3x-carousel__item-content').evaluate((element) => {
    const label = document.createElement('span')
    label.textContent = 'Scaled label '.repeat(8)
    label.style.fontSize = '200%'
    element.append(label)
  })
  const after = await item.boundingBox()
  expect(after).not.toBeNull()
  expect(after!.width).toBeCloseTo(before!.width, 1)
  expect(after!.height).toBeCloseTo(before!.height, 1)
  await expect(item).toHaveAttribute('aria-label', /1 of 5/)
  await expect(item).toHaveCSS('overflow', 'hidden')
})

test('actionable items render as buttons and report the activated item', async ({ page }) => {
  await page.getByRole('button', { name: '3 of 5: City at dusk' }).click()
  await expect(page.getByText('Activated: City at dusk')).toBeVisible()
})
