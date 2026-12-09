// Tour guiado: popover manual en top-layer, resalta un elemento por paso. Solo se lanza a pedido.

export interface TourStep {
  selector: string;
  title: string;
  text: string;
}

export function startSpotlightTour(steps: TourStep[]): void {
  const app = document.getElementById('app');
  const list = steps.filter((s) => document.querySelector(s.selector));
  if (!app || list.length === 0 || document.querySelector('.oa-tour')) return;

  const prevFocus = document.activeElement as HTMLElement | null;
  const root = document.createElement('div');
  root.className = 'oa-tour';
  root.setAttribute('popover', 'manual');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'oa-tour-title');
  root.innerHTML = `
    <div class="oa-tour-ring"></div>
    <div class="oa-tour-card">
      <span class="oa-tour-count"></span>
      <h2 id="oa-tour-title"></h2>
      <p></p>
      <div class="oa-modal-actions">
        <button type="button" class="oa-btn oa-btn-ghost oa-btn-sm" data-tour="skip">Omitir</button>
        <button type="button" class="oa-btn oa-btn-sm" data-tour="prev">Anterior</button>
        <button type="button" class="oa-btn oa-btn-primary oa-btn-sm" data-tour="next"></button>
      </div>
    </div>`;

  const ring = root.querySelector<HTMLElement>('.oa-tour-ring')!;
  const card = root.querySelector<HTMLElement>('.oa-tour-card')!;
  const next = root.querySelector<HTMLButtonElement>('[data-tour="next"]')!;
  const prev = root.querySelector<HTMLButtonElement>('[data-tour="prev"]')!;
  let idx = 0;

  const place = (): void => {
    const target = document.querySelector(list[idx].selector);
    if (!target) return;
    target.scrollIntoView({ block: 'center' });
    const r = target.getBoundingClientRect();
    const top = Math.max(4, r.top - 6);
    const bottom = Math.min(window.innerHeight - 4, r.bottom + 6);
    ring.style.cssText = `top:${top}px;left:${r.left - 6}px;width:${r.width + 12}px;height:${bottom - top}px`;
    const h = card.offsetHeight;
    const cardTop =
      bottom + 12 + h <= window.innerHeight
        ? bottom + 12
        : top - 12 - h >= 0
        ? top - 12 - h
        : window.innerHeight - h - 12;
    card.style.top = `${cardTop}px`;
    card.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - card.offsetWidth - 12))}px`;
  };

  const render = (): void => {
    const step = list[idx];
    root.querySelector('.oa-tour-count')!.textContent = `Paso ${idx + 1} de ${list.length}`;
    root.querySelector('h2')!.textContent = step.title;
    root.querySelector('p')!.textContent = step.text;
    prev.disabled = idx === 0;
    next.textContent = idx === list.length - 1 ? 'Finalizar' : 'Siguiente →';
    place();
  };

  const close = (): void => {
    window.removeEventListener('resize', place);
    app.inert = false;
    root.remove();
    prevFocus?.focus();
  };

  root.addEventListener('click', (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-tour]')?.dataset.tour;
    if (action === 'skip' || (action === 'next' && idx === list.length - 1)) close();
    else if (action === 'next') {
      idx += 1;
      render();
    } else if (action === 'prev') {
      idx -= 1;
      render();
    }
  });
  root.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
  });

  document.body.appendChild(root);
  // Sin soporte de popover, .oa-tour ya es position:fixed y se ve igual.
  root.showPopover?.();
  app.inert = true;
  window.addEventListener('resize', place);
  render();
  next.focus();
}
