import { previewFilm } from '../party-town/preview.js';
import { buildBedroom, avatar, COL, crowdLayout } from '../party-town/lib.js';
previewFilm(() => { const r = buildBedroom({ counterWord: 'ROWS' }); r.hero.setFace('shiver'); const b = avatar({ shirt: '#222', pants: '#222', shoe: '#111', extra: 'shades' }); b.root.position.set(3, 0, 0); b.setFace('smug'); r.scene.add(b.root); crowdLayout(30, -8, 8, -30, 0); return r; },
  [{ cam: [[0, 4, 14], [1, 3.5, 0]], label: 'bedroom + shades + shiver' }]);
