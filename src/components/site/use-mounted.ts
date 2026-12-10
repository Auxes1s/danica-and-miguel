import { useEffect, useState } from 'react'

/**
 * False during the server render and the first client render, true after. Every page is
 * prerendered to static HTML: anything that depends on the clock, the URL's query, the
 * device or localStorage renders only once this is true, so the HTML hydrates cleanly.
 */
export function useMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted
}
