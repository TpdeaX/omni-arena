export function detectTouchPrimary(setting: 'auto' | 'always' | 'off' = 'auto'): boolean {
  if (setting === 'always') return true;
  if (setting === 'off') return false;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const anyFine = window.matchMedia('(any-pointer: fine)').matches;
  const hoverNone = window.matchMedia('(hover: none)').matches;
  return coarse && (hoverNone || !anyFine);
}

/** El usuario está escribiendo o en un selector: las teclas son suyas, no del juego. */
export function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'color'].includes(type);
  }
  if ((el as HTMLElement).isContentEditable) return true;
  const role = el.getAttribute('role');
  return role === 'combobox' || role === 'listbox' || role === 'option' || role === 'textbox';
}

/**
 * True solo si hay un modal realmente visible. El modal de pausa vive siempre en el DOM
 * dentro de `.oa-overlay.is-hidden`, así que la mera presencia no cuenta.
 */
export function hasVisibleModal(root: ParentNode): boolean {
  if (root.querySelector('.oa-overlay:not(.is-hidden)')) return true;
  const dialogs = Array.from(
    root.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"], dialog[open]')
  );
  return dialogs.some((el) => el.closest('.is-hidden') === null && el.getClientRects().length > 0);
}
