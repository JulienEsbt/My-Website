import {afterEach, describe, expect, it, vi} from 'vitest'
import {applyInitialLanguage} from './entryLanguage.js'

describe('entry language', () => {
    afterEach(() => {
        localStorage.removeItem('julienesterbet.language')
        vi.unstubAllGlobals()
    })

    it.each([
        ['/?source=profile#portfolio', 'en-GB', null, 'fr'],
        ['/', 'fr-FR', 'en', 'fr'],
        ['/en', 'fr-FR', 'fr', 'en'],
        ['/reflections?lang=de', 'en-GB', 'en', 'fr'],
    ])(
        'opens %s in its own language with browser %s and saved choice %s',
        (href, locale, saved, language) => {
            vi.stubGlobal('navigator', {languages: [locale]})
            if (saved) localStorage.setItem('julienesterbet.language', saved)
            const documentElement = document.createElement('html')
            const locationObject = {replace: vi.fn()}
            const historyObject = {replaceState: vi.fn()}

            const result = applyInitialLanguage({
                href,
                documentElement,
                locationObject,
                historyObject,
            })

            expect(result).toMatchObject({language, redirecting: false})
            expect(documentElement.lang).toBe(language)
            expect(locationObject.replace).not.toHaveBeenCalled()
            expect(historyObject.replaceState).not.toHaveBeenCalled()
        }
    )

    it.each([
        ['/travel?trip=croatia-2026&lang=en#stories', '/en/travel?trip=croatia-2026#stories', 'en'],
        ['/en?lang=fr&source=profile#portfolio', '/?source=profile#portfolio', 'fr'],
    ])('loads the matching document for the historical link %s', (href, target, language) => {
        const locationObject = {replace: vi.fn()}
        const documentElement = document.createElement('html')
        const result = applyInitialLanguage({href, locationObject, documentElement})

        expect(result).toMatchObject({language, redirecting: true})
        expect(locationObject.replace).toHaveBeenCalledWith(target)
        expect(documentElement.dataset.languageEntryPending).toBe(language)
    })

    it('cleans the query in place when the document already has the requested language', () => {
        const historyObject = {state: {key: 'value'}, replaceState: vi.fn()}
        const locationObject = {replace: vi.fn()}
        const result = applyInitialLanguage({
            href: '/en/travel?trip=croatia-2026&lang=en#stories',
            historyObject,
            locationObject,
            documentElement: document.createElement('html'),
        })

        expect(result).toMatchObject({language: 'en', redirecting: false})
        expect(locationObject.replace).not.toHaveBeenCalled()
        expect(historyObject.replaceState).toHaveBeenCalledWith(
            historyObject.state,
            '',
            '/en/travel?trip=croatia-2026#stories'
        )
    })
})
