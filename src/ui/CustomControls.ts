import '../styles/custom-controls.css';
// Controles universales: combobox sin <select> nativo y confirmaciones con <dialog>.
// Escritorio: popover anclado en top-layer. Móvil (<640px): hoja inferior (ver styles/custom-controls.css).

export interface SelectOption {
  value: string;
  textContent: string;
  selected: boolean;
}

export type UniversalSelect = HTMLButtonElement & { addOption(opt: SelectOption): void };

/** Botón con la misma interfaz que usaba el select: `.value`, `.disabled` y evento `change`. */
export function createSelect(): UniversalSelect {
  const btn = document.createElement('button') as UniversalSelect;
  const options: SelectOption[] = [];
  btn.type = 'button';
  btn.dataset.oaSelect = '';
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');

  const show = (opt: SelectOption): void => {
    btn.value = opt.value;
    btn.textContent = opt.textContent;
  };
  btn.addOption = (opt) => {
    options.push({ ...opt });
    if (options.length === 1 || opt.selected) show(opt);
  };

  btn.addEventListener('click', () => {
    const label = btn.getAttribute('aria-label') ?? 'Elegir opción';
    const dlg = openDialog(btn.parentElement ?? document.body, 'oa-select-menu', label);
    btn.setAttribute('aria-expanded', 'true');
    dlg.addEventListener('close', () => {
      btn.setAttribute('aria-expanded', 'false');
      if (btn.isConnected) btn.focus();
    });

    const head = document.createElement('div');
    head.className = 'oa-select-head';
    const title = document.createElement('strong');
    title.textContent = label;
    const close = dialogButton('Cerrar', 'oa-btn oa-btn-sm oa-btn-ghost', () => dlg.close());
    head.append(title, close);

    const list = document.createElement('div');
    list.className = 'oa-select-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', label);
    for (const opt of options) {
      const item = dialogButton(opt.textContent, 'oa-select-option', () => {
        const changed = btn.value !== opt.value;
        show(opt);
        dlg.close();
        if (changed) btn.dispatchEvent(new Event('change'));
      });
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(opt.value === btn.value));
      list.appendChild(item);
    }
    list.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const items = Array.from(list.querySelectorAll<HTMLButtonElement>('button'));
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      items[(idx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    });

    dlg.append(head, list);
    dlg.showModal();

    if (window.innerWidth >= 640) {
      const r = btn.getBoundingClientRect();
      const h = dlg.offsetHeight;
      const top = r.bottom + 6 + h > window.innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6;
      dlg.style.margin = '0';
      dlg.style.top = `${top}px`;
      dlg.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - dlg.offsetWidth - 8))}px`;
    }
    (list.querySelector<HTMLButtonElement>('[aria-selected="true"]') ?? list.querySelector('button'))?.focus();
  });

  return btn;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
}

export function confirmDialog(host: HTMLElement, opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const dlg = openDialog(host, 'oa-confirm', opts.title);
    const h = document.createElement('h2');
    h.textContent = opts.title;
    const p = document.createElement('p');
    p.textContent = opts.message;
    const row = document.createElement('div');
    row.className = 'oa-modal-actions';
    const cancel = dialogButton(opts.cancelLabel ?? 'Cancelar', 'oa-btn', () => dlg.close());
    const ok = dialogButton(
      opts.confirmLabel,
      `oa-btn ${opts.danger ? 'oa-btn-danger' : 'oa-btn-primary'}`,
      () => dlg.close('ok')
    );
    row.append(cancel, ok);
    dlg.append(h, p, row);
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'));
    dlg.showModal();
    cancel.focus();
  });
}

function dialogButton(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

function openDialog(host: HTMLElement, className: string, label: string): HTMLDialogElement {
  const dlg = document.createElement('dialog');
  dlg.className = className;
  dlg.setAttribute('aria-label', label);
  // Las teclas del diálogo no deben pausar la partida ni tocar notas.
  dlg.addEventListener('keydown', (e) => e.stopPropagation());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());
  host.appendChild(dlg);
  return dlg;
}
