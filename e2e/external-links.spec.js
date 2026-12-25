import {test, expect} from '@playwright/test'

test('public portfolio links follow the language of the page', async ({page}) => {
    for (const [path, english, french] of [
        ['#portfolio', 'View site', 'Voir le site'],
        ['/projects/my-website', 'View current public site', 'Voir le site public actuel'],
        ['/resume', 'Julien Esterbet’s portfolio', 'Portfolio de Julien Esterbet'],
    ]) {
        await page.goto(`/en${path}`)
        await page.locator('#prerendered-content').waitFor({state: 'detached'})
        if (path === '#portfolio') await page.getByRole('tab', {name: /My-Website/}).click()
        const link = page.getByRole('link', {name: english, exact: true})
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('rel', /noreferrer/)
        await expect.soft(link).toHaveAttribute('href', 'https://www.julienesterbet.com/en')

        await page.locator('a.lang-switch').click()
        await expect(page.getByRole('link', {name: french, exact: true})).toHaveAttribute(
            'href',
            /^https:\/\/(www\.)?julienesterbet\.com\/?$/
        )
    }
})

test('external destinations keep the portfolio open in both languages', async ({page}) => {
    for (const path of ['/resources', '/en/resources', '/privacy', '/en/privacy']) {
        await page.goto(path)
        await page.locator('#prerendered-content').waitFor({state: 'detached'})
        const links = page.locator('a[href^="https://"]')
        expect(await links.count()).toBeGreaterThan(0)
        for (const link of await links.all()) {
            await expect(link).toHaveAttribute('target', '_blank')
            await expect(link).toHaveAttribute('rel', /noreferrer/)
        }
    }
})
