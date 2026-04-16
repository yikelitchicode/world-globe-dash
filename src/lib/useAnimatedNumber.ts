import { useEffect, useRef, useState } from 'react'

export function animateValue(
  from: number,
  to: number,
  duration: number,
  onUpdate: (value: number) => void,
) {
  const start = performance.now()
  const delta = to - from
  let frame = 0

  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / duration)
    const eased = 1 - Math.pow(1 - progress, 3)
    onUpdate(from + delta * eased)

    if (progress < 1) {
      frame = window.requestAnimationFrame(tick)
    }
  }

  frame = window.requestAnimationFrame(tick)
  return () => window.cancelAnimationFrame(frame)
}

export function useAnimatedNumber(target: number, duration = 900) {
  const [value, setValue] = useState(target)
  const previous = useRef(target)

  useEffect(() => {
    const cancel = animateValue(previous.current, target, duration, setValue)
    previous.current = target
    return cancel
  }, [target, duration])

  return value
}
