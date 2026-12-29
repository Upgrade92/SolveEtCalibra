import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from './i18n'
import { hints, type Hint } from './i18n/hints'

// Keep blocked actions discoverable by keyboard, mouse and touch. Never forward a blocked click.
export function ActionButton({
  disabled,
  why,
  onClick,
  ...props
}: ComponentProps<'button'> & { why: Hint }) {
  const { language } = useI18n()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const id = useId()
  const tip = useRef<HTMLSpanElement>(null)
  const text = hints[why][language === 'de' ? 0 : 1]
  const shown = disabled && anchor
  useLayoutEffect(() => {
    const el = tip.current
    if (!shown || !el) return
    const r = shown.getBoundingClientRect()
    const left = Math.max(
      8,
      Math.min(innerWidth - el.offsetWidth - 8, r.left + (r.width - el.offsetWidth) / 2),
    )
    el.style.left = left + 'px'
    el.style.top =
      (r.bottom + el.offsetHeight + 6 <= innerHeight
        ? r.bottom
        : Math.max(6, r.top - el.offsetHeight)) + 'px'
  }, [shown, text])
  useEffect(() => {
    if (!shown) {
      setAnchor(null)
      return
    }
    const hide = () => setAnchor(null)
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        hide()
      }
    }
    const outside = (e: PointerEvent) => {
      if (!shown.contains(e.target as Node)) hide()
    }
    document.addEventListener('keydown', escape, true)
    document.addEventListener('pointerdown', outside, true)
    window.addEventListener('resize', hide)
    window.addEventListener('scroll', hide, true)
    return () => {
      document.removeEventListener('keydown', escape, true)
      document.removeEventListener('pointerdown', outside, true)
      window.removeEventListener('resize', hide)
      window.removeEventListener('scroll', hide, true)
    }
  }, [shown])
  return (
    <button
      type="button"
      {...props}
      aria-disabled={disabled || undefined}
      aria-description={disabled && !shown ? text : undefined}
      aria-describedby={shown ? id : props['aria-describedby']}
      onMouseEnter={(e) => {
        if (disabled) setAnchor(e.currentTarget)
      }}
      onMouseLeave={(e) => {
        if (e.currentTarget !== document.activeElement && e.relatedTarget !== tip.current)
          setAnchor(null)
      }}
      onFocus={(e) => {
        if (disabled) setAnchor(e.currentTarget)
      }}
      onBlur={() => setAnchor(null)}
      onClick={
        disabled
          ? (e) => {
              e.preventDefault()
              e.stopPropagation()
              setAnchor(e.currentTarget)
            }
          : onClick
      }
    >
      {props.children}
      {shown &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            className="action-hint"
            ref={tip}
            onMouseLeave={(e) => {
              if (shown !== document.activeElement && e.relatedTarget !== shown) setAnchor(null)
            }}
          >
            {text}
          </span>,
          shown.closest('dialog') ?? document.body,
        )}
    </button>
  )
}
