// A press held for `ms` milliseconds, with the mouse, a finger or a pen. The hidden member
// picker opens this way. Moving more than 10 px cancels it, so scrolling never opens it.

import { useCallback, useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'

export interface LongPress {
  onPointerDown: (e: PointerEvent) => void
  onPointerMove: (e: PointerEvent) => void
  onPointerUp: () => void
  onPointerLeave: () => void
  onPointerCancel: () => void
  onContextMenu: (e: MouseEvent) => void
}

export function useLongPress(onLongPress: () => void, ms = 600): {
  handlers: LongPress
  /** True once, right after a long press: lets the click that ends it do nothing. */
  consumeLongPress: () => boolean
} {
  const timer = useRef<number | undefined>(undefined)
  const origin = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)
  const callback = useRef(onLongPress)
  useEffect(() => {
    callback.current = onLongPress
  }, [onLongPress])

  const cancel = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = undefined
    origin.current = null
  }, [])
  useEffect(() => cancel, [cancel])

  const handlers: LongPress = {
    onPointerDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      cancel()
      fired.current = false
      origin.current = { x: e.clientX, y: e.clientY }
      timer.current = window.setTimeout(() => {
        timer.current = undefined
        origin.current = null
        fired.current = true
        callback.current()
      }, ms)
    },
    onPointerMove(e) {
      const start = origin.current
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancel()
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    // A long touch opens the context menu on Android: not here.
    onContextMenu(e) {
      if (timer.current !== undefined || fired.current) e.preventDefault()
    },
  }

  const consumeLongPress = useCallback(() => {
    const was = fired.current
    fired.current = false
    return was
  }, [])

  return { handlers, consumeLongPress }
}
