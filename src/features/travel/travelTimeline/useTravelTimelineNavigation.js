import {useCallback, useEffect} from 'react'
import {useLocation, useNavigate} from 'react-router-dom'
import {languageFromPath, localizedPath} from '../../../config/localizedPaths.js'
import trips from '../../../data/travel/trips.js'

export default function useTravelTimelineNavigation(routeTripId) {
    const {pathname, search, state, key} = useLocation()
    const navigate = useNavigate()
    const language = languageFromPath(pathname)
    const listPath = localizedPath('/travel', language)
    const params = new URLSearchParams(search)
    const requestedId = routeTripId ?? params.get('trip')
    params.delete('trip')
    const remainingSearch = params.toString()
    const requestedTrip = trips.find(({id}) => id === requestedId)
    const listOrigin = state?.travelTimelineOrigin

    const tripLocation = useCallback(
        (id) => ({pathname: `${listPath}/${id}`, search: remainingSearch}),
        [listPath, remainingSearch]
    )

    useEffect(() => {
        if (routeTripId || !requestedTrip) return
        navigate(
            {...tripLocation(requestedTrip.id), hash: '#stories'},
            {replace: true, preventScrollReset: true}
        )
    }, [navigate, requestedTrip, routeTripId, tripLocation])

    useEffect(() => {
        if (!routeTripId || !requestedTrip || listOrigin) return
        const frame = requestAnimationFrame(() => {
            document.getElementById('stories')?.scrollIntoView?.({block: 'start'})
        })
        return () => cancelAnimationFrame(frame)
    }, [routeTripId, requestedTrip, listOrigin])

    function tripLinkProps(id) {
        return {
            to: tripLocation(id),
            state: {travelTimelineOrigin: listOrigin ?? key},
            preventScrollReset: true,
        }
    }

    function returnToTimeline() {
        navigate(
            {pathname: listPath, search: remainingSearch, hash: listOrigin ? '' : '#stories'},
            {
                replace: true,
                preventScrollReset: true,
                state: listOrigin ? {travelTimelineOrigin: listOrigin} : null,
            }
        )
    }

    function returnToHome(id) {
        navigate(`${localizedPath('/', language)}#home-travel`, {state: {homeTrip: id}})
    }

    return {
        requestedTrip,
        isListRoute: !requestedId,
        fromTimeline: Boolean(listOrigin),
        fromHome: state?.fromHome === 'travel',
        tripLinkProps,
        returnToTimeline,
        returnToHome,
    }
}
