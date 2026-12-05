import {test, expect, chromium, webkit} from '@playwright/test'

for (const [engine, browserType] of Object.entries({chromium, webkit})) {
    test(`recovers from a malformed fragment and restores route focus in ${engine}`, async () => {
        const browser = await browserType.launch()
        try {
            const context = await browser.newContext({
                locale: 'en-GB',
                reducedMotion: 'reduce',
                viewport: {width: 390, height: 844},
            })
            const page = await context.newPage()
            await page.goto('http://localhost:4173/en/reflections#%')
            await page.locator('#prerendered-content').waitFor({state: 'detached'})

            const navigation = page.getByRole('navigation', {name: 'Primary navigation'})
            await navigation.getByRole('button', {name: 'Open navigation'}).press('Enter')
            const menuLinks = await navigation.getByRole('link').all()
            expect(menuLinks.length).toBeGreaterThan(1)
            await expect(menuLinks[0]).toBeFocused()
            for (const link of menuLinks.slice(1)) {
                await page.keyboard.press('Tab')
                await expect(link).toBeFocused()
            }
            await page.keyboard.press('Shift+Tab')
            await expect(menuLinks.at(-2)).toBeFocused()
            await page.keyboard.press('Tab')
            await expect(menuLinks.at(-1)).toBeFocused()
            await page.keyboard.press('Tab')
            await expect(navigation.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
            await navigation.getByRole('button', {name: 'Open navigation'}).press('Enter')
            await navigation.getByRole('link', {name: 'Portfolio', exact: true}).press('Enter')

            await expect(page).toHaveURL(/\/en$/)
            const main = page.locator('#main')
            await expect(
                main.getByRole('heading', {name: 'Julien Esterbet', exact: true})
            ).toBeVisible()
            await expect(main).toBeFocused()
            const rail = main.locator('.mobile-home-entry__links .header-socials')
            const bounds = await rail.evaluate((element) => ({
                height: element.clientHeight,
                highlight: parseFloat(getComputedStyle(element, '::before').height),
            }))
            expect(bounds.highlight).toBeGreaterThan(0)
            expect(bounds.highlight).toBeLessThanOrEqual(bounds.height)
        } finally {
            await browser.close()
        }
    })

    for (const route of ['/', '/web3']) {
        test(`navigation remains visible with delayed animation frames in ${engine} on ${route}`, async () => {
            const browser = await browserType.launch()
            try {
                const context = await browser.newContext({
                    viewport: {width: 1710, height: 980},
                    locale: 'fr-FR',
                    reducedMotion: 'no-preference',
                })
                // Reproduce a browser that delays animation frames during startup.
                // Hydration must leave navigation visible without relying on a GSAP tick.
                await context.addInitScript(() => {
                    const requestFrame = window.requestAnimationFrame.bind(window)
                    const started = performance.now()
                    window.requestAnimationFrame = (callback) =>
                        requestFrame((time) => {
                            if (performance.now() - started < 1500) callback(time)
                        })
                })
                const page = await context.newPage()
                await page.goto(`http://localhost:4173${route}`)
                await page.locator('#prerendered-content').waitFor({state: 'detached'})
                // Let mount effects run, then inspect controls with animation frames stalled.
                await page.waitForTimeout(1800)
                const nav = page.locator('header .header-socials')
                await expect(nav).toBeVisible()
                const hiddenAncestors = await nav.evaluate((el) => {
                    const hidden = []
                    for (let node = el; node; node = node.parentElement) {
                        const style = getComputedStyle(node)
                        if (Number(style.opacity) === 0 || style.visibility === 'hidden')
                            hidden.push(node.className || node.tagName)
                    }
                    return hidden
                })
                expect(hiddenAncestors).toEqual([])
                if (route === '/') {
                    const dock = page.locator('.section-nav')
                    await expect(dock).toBeVisible()
                    await expect(dock).toHaveCSS('opacity', '1')
                    await expect(dock).toHaveCSS('filter', 'none')
                }
                await expect(nav.getByRole('link', {name: 'LinkedIn'})).toHaveAttribute(
                    'href',
                    /linkedin\.com/
                )
                await expect(nav.getByRole('link', {name: 'GitHub'})).toHaveAttribute(
                    'href',
                    /github\.com/
                )
            } finally {
                await browser.close()
            }
        })
    }
}
