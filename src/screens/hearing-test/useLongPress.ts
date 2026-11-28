import { useEffect, useRef, type MouseEvent } from 'react'

/** Pointer handlers that call `onLongPress` after a press of `ms` milliseconds. */
export function useLongPress(onLongPress: () => void, ms = 700) {
  const timer = useRef<number | undefined>(undefined)
  const callback = useRef(onLongPress)

  useEffect(() => {
    callback.current = onLongPress
  }, [onLongPress])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const cancel = () => window.clearTimeout(timer.current)
  return {
    onPointerDown: () => {
      cancel()
      timer.current = window.setTimeout(() => callback.current(), ms)
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  }
}
