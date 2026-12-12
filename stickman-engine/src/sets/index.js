import { buildHarbour } from './harbour.js';
import { buildOfficeDesk, buildHall } from './inserts.js';
import { buildPlaceholder } from './placeholder.js';
import { buildOutback } from './outback.js';
import { buildDeskProps } from './deskProps.js';
import { buildStreet } from './street.js';
import { buildBar } from './bar.js';
import { buildStudio } from './studio.js';
import { buildStore } from './store.js';
import { buildGreece } from './greece.js';
import { buildBalloon } from './balloon.js';
import { buildBridges } from './bridges.js';
import { buildGameshow } from './gameshow.js';
import { buildShenandoah } from './shenandoah.js';
import { buildEddystone } from './eddystone.js';
import { buildThames } from './thames.js';
import { buildParis } from './paris.js';
import { buildPisa } from './pisa.js';
import { buildManhattan } from './manhattan.js';
import { buildLiner } from './liner.js';
import { buildJungle } from './jungle.js';
import { buildClover } from './clover.js';
import { buildNorthend } from './northend.js';
import { dressSet } from './dress.js';

export const BUILDERS = {
  harbour: buildHarbour,
  'office-desk': buildOfficeDesk,
  hall: buildHall,
  placeholder: buildPlaceholder,
  outback: buildOutback,
  'desk-props': buildDeskProps,
  street: buildStreet,
  bar: buildBar,
  studio: buildStudio,
  store: buildStore,
  greece: buildGreece,
  balloon: buildBalloon,
  bridges: buildBridges,
  gameshow: buildGameshow,
  shenandoah: buildShenandoah,
  eddystone: buildEddystone,
  thames: buildThames,
  paris: buildParis,
  pisa: buildPisa,
  manhattan: buildManhattan,
  liner: buildLiner,
  jungle: buildJungle,
  clover: buildClover,
  northend: buildNorthend,
};

const setCache = new Map();

export function buildSet(name, opts = {}, ctx = {}) {
  const builder = BUILDERS[name];
  if (!builder) {
    throw new Error(
      `src/sets/index.js: unknown set "${name}". Known sets: ${Object.keys(BUILDERS).join(', ')}`
    );
  }

  const key = `${name}|${JSON.stringify(opts || {})}`;
  if (setCache.has(key)) {
    return setCache.get(key);
  }

  const built = builder(opts, ctx);
  if (opts?.dress) {
    const dressSeed = opts.dress.seed ?? `dress:${name}:${JSON.stringify(opts.dress)}`;
    const dressed = dressSet(built.group, opts.dress, dressSeed);
    const origDispose = built.dispose;
    built.dispose = () => {
      dressed?.dispose?.();
      origDispose?.();
    };
  }
  setCache.set(key, built);
  return built;
}
