import {languageFromPath, languageSwitchUrl} from '../config/localizedPaths.js'

export const applyInitialLanguage = ({
    href = globalThis.location?.href,
    historyObject = globalThis.history,
    locationObject = globalThis.location,
    documentElement = globalThis.document?.documentElement,
} = {}) => {
    const url = new URL(href, 'https://www.julienesterbet.com')
    const language = languageFromPath(url.pathname)
    const requestedLanguage = url.searchParams.get('lang')

    if (requestedLanguage === 'fr' || requestedLanguage === 'en') {
        const targetUrl = languageSwitchUrl(url.href, requestedLanguage)
        if (new URL(targetUrl, url).pathname !== url.pathname) {
            // Load the localized document so its HTML and canonical match the URL.
            if (documentElement) documentElement.dataset.languageEntryPending = requestedLanguage
            locationObject.replace(targetUrl)
            return {language: requestedLanguage, redirecting: true}
        }
        historyObject?.replaceState(historyObject.state, '', targetUrl)
    }

    if (documentElement) documentElement.lang = language
    return {language, redirecting: false}
}
