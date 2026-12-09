import {act, render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {createMemoryRouter, RouterProvider, useParams} from 'react-router-dom'
import {afterEach, describe, expect, it, vi} from 'vitest'
import TravelTimeline from './TravelTimeline.jsx'

vi.mock('../travelGallery/TravelGallery.jsx', () => ({default: () => null}))

function TravelRoute() {
    const {tripId} = useParams()
    return <TravelTimeline routeTripId={tripId} />
}

function renderTimeline(entry) {
    const router = createMemoryRouter(
        [
            {path: '/en?/travel/:tripId?', Component: TravelRoute},
            {path: '/en?', element: <main>Home</main>},
        ],
        {initialEntries: [entry]}
    )
    render(<RouterProvider router={router} />)
    return router
}

describe('travel journal links', () => {
    afterEach(() => vi.unstubAllGlobals())

    it('opens the exact trip identified by a clean URL', () => {
        renderTimeline('/travel/croatia-2026')
        expect(document.querySelector('#travel-detail-title')).toHaveTextContent('Dubrovnik')
        expect(screen.getByRole('link', {current: true})).toHaveTextContent('2026')
        expect(document.getElementById('stories')).toBeInTheDocument()
    })

    it('keeps an old journal link working and replaces it with its clean URL', async () => {
        const router = renderTimeline('/travel?view=map&trip=croatia-2026#stories')

        expect(document.querySelector('#travel-detail-title')).toHaveTextContent('Dubrovnik')
        await waitFor(() => {
            expect(router.state.historyAction).toBe('REPLACE')
            expect(router.state.location).toMatchObject({
                pathname: '/travel/croatia-2026',
                search: '?view=map',
                hash: '#stories',
            })
        })
    })

    it('preserves the localized list entry and its filters across Back and Forward', async () => {
        const user = userEvent.setup()
        const router = renderTimeline('/en/travel?view=list')
        const listKey = router.state.location.key
        const dubrovnik2026 = screen
            .getAllByRole('link', {name: /Dubrovnik/i})
            .find((link) => link.textContent.includes('2026'))
        expect(dubrovnik2026).toHaveAttribute('href', '/en/travel/croatia-2026?view=list')
        await user.click(dubrovnik2026)
        expect(router.state.location).toMatchObject({
            pathname: '/en/travel/croatia-2026',
            search: '?view=list',
            state: {travelTimelineOrigin: listKey},
        })
        await act(() => router.navigate(-1))
        expect(router.state.location.key).toBe(listKey)
        expect(document.querySelector('.travel-timeline__detail')).not.toHaveClass('mobile-open')
        await act(() => router.navigate(1))
        expect(document.querySelector('.travel-timeline__detail')).toHaveClass('mobile-open')
        await user.click(document.querySelector('.travel-timeline__back'))
        expect(router.state.historyAction).toBe('REPLACE')
        expect(router.state.location).toMatchObject({
            pathname: '/en/travel',
            search: '?view=list',
            hash: '',
            state: {travelTimelineOrigin: listKey},
        })
    })

    it('dismisses a shared mobile journal with Escape and scrolls after unlocking the page', async () => {
        const matchMedia = window.matchMedia
        vi.stubGlobal('matchMedia', (query) => ({
            ...matchMedia(query),
            matches: query.includes('(max-width: 700px)'),
        }))
        const user = userEvent.setup()
        const router = renderTimeline('/travel/croatia-2026?view=map')
        expect(screen.getByRole('dialog', {name: 'Dubrovnik'})).toBeInTheDocument()
        expect(document.body.style.position).toBe('fixed')

        const onReturnScroll = vi.fn()
        document.getElementById('stories').scrollIntoView = (options) => {
            if (options.behavior === 'instant') onReturnScroll(document.body.style.position)
        }
        await user.keyboard('{Escape}')
        await waitFor(() => expect(onReturnScroll).toHaveBeenCalledWith(''))
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        expect(router.state.location).toMatchObject({
            pathname: '/travel',
            search: '?view=map',
            hash: '#stories',
            state: null,
        })
    })

    it('returns to the localized home carousel with the same trip selected', async () => {
        const user = userEvent.setup()
        const router = renderTimeline({
            pathname: '/en/travel/guadeloupe-2025',
            state: {fromHome: 'travel'},
        })
        await user.click(document.querySelector('.travel-timeline__back'))
        expect(router.state.location).toMatchObject({
            pathname: '/en',
            hash: '#home-travel',
            state: {homeTrip: 'guadeloupe-2025'},
        })
    })

    it('falls back safely for an unknown trip', () => {
        renderTimeline('/travel?trip=unknown#stories')
        expect(screen.getAllByRole('link', {current: true})).toHaveLength(1)
        expect(document.querySelector('#travel-detail-title')).not.toHaveTextContent('unknown')
    })
})
