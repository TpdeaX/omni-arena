// Lógica pura de las pestañas del Hub (se prueba sin DOM en tests/hub-tabs.test.ts).
import { GAME_CATALOG, STANDALONE_IDS } from '../catalog.ts';
import { NEUROLAB_CORE_IDS } from '../state/NeuroStore.ts';
import { isBoardPartyGame } from '../types.ts';
import type { AcademySubFilter, HubTabId, StandaloneGameId } from '../types.ts';

export const TAB_ORDER: { id: HubTabId; label: string }[] = [
  { id: 'academy', label: 'Academias Guiadas' },
  { id: 'neurolab', label: 'NeuroLab' },
  { id: 'boardparty', label: 'Mesa y Fiesta' },
  { id: 'dexterity2d', label: 'Destreza 2D' },
  { id: 'action3d', label: 'Acción 3D' },
  { id: 'all', label: 'Todo' },
];

/**
 * Si un juego aparece en la cuadrícula de la pestaña. NeuroLab no lista juegos: muestra su
 * propio panel y las 7 disciplinas viven en Academias Guiadas (subfiltro NeuroLab).
 */
export function matchesTab(
  id: StandaloneGameId,
  tab: HubTabId,
  academySub: AcademySubFilter
): boolean {
  const desc = GAME_CATALOG[id];
  if (tab === 'all') return true;
  if (tab === 'neurolab') return false;
  if (tab === 'boardparty') return desc.category === 'boardparty' || isBoardPartyGame(desc);
  if (desc.category !== tab) return false;
  if (tab === 'academy' && academySub !== 'all') return desc.academyGroup === academySub;
  return true;
}

export function countTabs(): Record<HubTabId, number> {
  const count = (tab: HubTabId): number =>
    STANDALONE_IDS.filter((id) => matchesTab(id, tab, 'all')).length;
  return {
    academy: count('academy'),
    neurolab: NEUROLAB_CORE_IDS.length,
    boardparty: count('boardparty'),
    dexterity2d: count('dexterity2d'),
    action3d: count('action3d'),
    all: STANDALONE_IDS.length,
  };
}
