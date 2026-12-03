import { useLayoutEffect, useRef, type RefObject } from 'react'

/**
 * Browsers drop focus from a button when it becomes disabled, which loses a keyboard user's place.
 * Put the returned ref on the button: if it had focus, it gets it back once enabled, unless the user has moved on.
 * If the user pressed the button and it is gone by then, `fallbackRef` gets the focus instead.
 *
 * Focus is followed through events, because by the time an effect sees `disabled` it may already be lost.
 */
export function useRestoreFocus(
  disabled: boolean,
  fallbackRef?: RefObject<HTMLElement | null>,
): RefObject<HTMLButtonElement | null> {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const ownsFocus = useRef(false)
  const wasPressed = useRef(false)

  useLayoutEffect(() => {
    function onFocusIn(event: FocusEvent) {
      ownsFocus.current = event.target === buttonRef.current
    }
    function onFocusOut(event: FocusEvent) {
      const button = buttonRef.current
      // Not the user leaving: the browser dropping a disabled button, or a window switch (the button stays active).
      if (event.target !== button || button?.disabled || document.activeElement === button) return
      ownsFocus.current = false
    }
    function onWindowBlur() {
      // The user left the app while waiting, so don't move focus behind their back.
      if (!buttonRef.current || buttonRef.current.disabled) ownsFocus.current = false
    }
    function onClick(event: MouseEvent) {
      if (event.target instanceof Node && buttonRef.current?.contains(event.target)) wasPressed.current = true
    }
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    document.addEventListener('click', onClick, true)
    window.addEventListener('blur', onWindowBlur)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [])

  useLayoutEffect(() => {
    if (disabled) return
    const target = buttonRef.current ?? (wasPressed.current ? fallbackRef?.current : null)
    wasPressed.current = false
    // preventScroll: the user may have scrolled down the list while the request ran.
    if (ownsFocus.current) target?.focus({ preventScroll: true })
  }, [disabled, fallbackRef])

  return buttonRef
}
