import { vi } from 'vitest'

/**
 * Browsers drop focus from a button that becomes disabled; jsdom doesn't. This does it at the earliest possible moment,
 * while React is still applying `disabled` and before any effect runs. Undo with vi.restoreAllMocks().
 */
export function dropFocusOnDisable(): void {
  const setAttribute = Element.prototype.setAttribute
  vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name, value) {
    setAttribute.call(this, name, value)
    if (name === 'disabled' && this instanceof HTMLElement && this === document.activeElement) this.blur()
  })
}
