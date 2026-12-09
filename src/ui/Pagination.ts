// Paginación universal: « ‹ 1 2 3 4 5 … N › » + "Ir a página".

/** Números a mostrar; 0 representa los puntos suspensivos. */
export function pageItems(page: number, pages: number): number[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, pages];
  if (page >= pages - 3) return [1, 0, pages - 4, pages - 3, pages - 2, pages - 1, pages];
  return [1, 0, page - 1, page, page + 1, 0, pages];
}

export function createPagination(opts: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}): HTMLElement {
  const pages = Math.max(1, Math.ceil(opts.total / opts.pageSize));
  const page = Math.min(pages, Math.max(1, opts.page));
  const go = (n: number): void => {
    const next = Math.min(pages, Math.max(1, Math.round(n) || page));
    if (next !== page) opts.onChange(next);
  };

  const nav = document.createElement('nav');
  nav.className = 'oa-pagination';
  nav.setAttribute('aria-label', 'Paginación');

  const btn = (text: string, target: number, label: string): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'oa-page-btn';
    b.textContent = text;
    b.setAttribute('aria-label', label);
    b.disabled = target < 1 || target > pages || target === page;
    b.addEventListener('click', () => go(target));
    return b;
  };

  const row = document.createElement('div');
  row.className = 'oa-page-row';
  row.append(btn('«', 1, 'Primera página'), btn('‹', page - 1, 'Página anterior'));
  for (const n of pageItems(page, pages)) {
    if (n === 0) {
      const dots = document.createElement('span');
      dots.textContent = '…';
      row.appendChild(dots);
      continue;
    }
    const b = btn(String(n), n, `Página ${n}`);
    if (n === page) {
      b.classList.add('is-active');
      b.setAttribute('aria-current', 'page');
    }
    row.appendChild(b);
  }
  row.append(btn('›', page + 1, 'Página siguiente'), btn('»', pages, 'Última página'));

  const info = document.createElement('span');
  info.className = 'oa-page-info';
  info.textContent = `${opts.total} registros · Página ${page} de ${pages}`;

  const jump = document.createElement('label');
  jump.className = 'oa-page-jump';
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '1';
  input.max = String(pages);
  input.value = String(page);
  input.addEventListener('change', () => go(Number(input.value)));
  jump.append('Ir a página', input);

  nav.append(row, info, jump);
  return nav;
}
