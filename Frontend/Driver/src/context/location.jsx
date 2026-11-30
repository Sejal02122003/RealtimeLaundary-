import { createContext, useCallback, useContext, useEffect } from 'react'
import { useLiveShare } from '../../../User/src/hooks/useLiveShare.js'
import { useSession } from './session.jsx'

const LocationContext = createContext(null)

/** Sends the driver's position on every screen while they are online. */
export function LocationProvider({ children }) {
  const { token, driver, request } = useSession()
  const unknown = Boolean(token) && !driver

  // After a reload, the app may open on a screen that does not load the profile.
  useEffect(() => {
    if (unknown) request('/me').catch(() => {})
  }, [unknown, request])

  const send = useCallback(
    async (position) => {
      try {
        return await request('/me/location', { method: 'POST', body: position })
      } catch (err) {
        // The office may have taken this driver offline.
        if (err.status === 409 || err.status === 403) await request('/me')
        throw err
      }
    },
    [request],
  )
  const live = useLiveShare(driver?.status === 'approved' && driver.online, send)

  return <LocationContext.Provider value={live}>{children}</LocationContext.Provider>
}

/** { status, position, reply: { zone, inUse } } */
export const useDriverLocation = () => useContext(LocationContext)
