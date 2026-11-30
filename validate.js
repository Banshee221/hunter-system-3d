// Server-side sanity check for saved progress (keeps casual cheaters out).
const DEF = { lvl: 1, xp: 0, pts: 0, str: 5, agi: 5, vit: 5, int: 5, gate: 1, best: 1, skin: 0 };
const SKIN_LV = [1, 1, 5, 10, 15, 20]; // must match the skins in the game

function clean(d) {
  if (!d || typeof d !== 'object') return null;
  const o = {};
  for (const k of Object.keys(DEF)) {
    const v = Number(d[k] === undefined && k === 'skin' ? 0 : d[k]);
    if (!Number.isInteger(v)) return null;
    o[k] = v;
  }
  if (o.lvl < 1 || o.lvl > 100) return null;
  if (o.gate < 1 || o.best < o.gate || o.best > 500) return null;
  if (o.xp < 0 || o.xp >= Math.floor(40 * Math.pow(o.lvl, 1.5))) return null;
  if (o.pts < 0) return null;
  for (const k of ['str', 'agi', 'vit', 'int']) if (o[k] < 5 || o[k] > 5 + 3 * (o.lvl - 1)) return null;
  if (o.str + o.agi + o.vit + o.int + o.pts !== 20 + 3 * (o.lvl - 1)) return null;
  if (o.skin < 0 || o.skin >= SKIN_LV.length || o.lvl < SKIN_LV[o.skin]) return null;
  return o;
}
module.exports = { DEF, clean };
