import { useLocation } from '@tanstack/react-router'
import { useEffect } from 'react'

/** The page's own colour, where nothing marked tints it. */
export const IVORY = '#fbf8f1'

/**
 * The browser's own bars take the colour of what is under them.
 *
 * iOS 26 Safari tints the band behind the status bar, and the one behind its floating toolbar,
 * from the page's background colour (it no longer follows theme-color). So the page background
 * (`--chrome` on <html>, painted on html and body by styles.css) follows whichever element marked
 * `data-tint="<colour>"` lies under the top edge of the screen: French Blue over the home hero,
 * ivory everywhere else. theme-color follows too, for the browsers that still read it.
 *
 * The first value is set in the prerendered HTML (__root.tsx), so the first paint is right.
 */
export function ChromeTint() {
  const pathname = useLocation({ select: (l) => l.pathname })
  useEffect(() => {
    const html = document.documentElement
    let frame = 0
    const update = () => {
      frame = 0
      const under = [...document.querySelectorAll<HTMLElement>('[data-tint]')].find((el) => {
        const box = el.getBoundingClientRect()
        return box.top <= 1 && box.bottom > 1
      })
      const color = under?.dataset.tint ?? IVORY
      if (html.style.getPropertyValue('--chrome') === color) return
      html.style.setProperty('--chrome', color)
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', color))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    // Read again whenever the layout settles (styles and fonts arriving, sections growing), not
    // only on a scroll: the first reading can come before the page has its final shape.
    const layout = new ResizeObserver(onScroll)
    layout.observe(document.body)
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll, { passive: true })
    addEventListener('load', onScroll)
    return () => {
      layout.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      removeEventListener('load', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [pathname])
  return null
}
