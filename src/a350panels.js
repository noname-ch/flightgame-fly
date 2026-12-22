// The A350's panels as things you can press: every panel its own raised plate with its fasteners and a gap round it,
// every pushbutton a cap that goes down and comes up again, guards that open, knobs and toggles that turn.
//
// Where they are was read off photos of the real flight deck, laid out flat in millimetres (the cameras are those of
// tools/build_a350_windows.py): the overhead, the pedestal, the strips beside the screens, the glareshield's ends.
// What the captions say where the photos are too coarse to read follows the A320's panels.
//
// What a control does: `use` names one of the A320-family controls of src/panels.js (its lights and its switch, so
// the systems work as before). A control without one does nothing yet, but is pressed, lights up and is remembered:
//
//     FG.buttons.state['ovh.fctl.prim-1']      { n: how often, on: latched, at: position, t: when }
//     FG.buttons.on('ovh.fctl.prim-1', (s, id) => ...)       ('*': any of them); returns what takes it off again
//     FG.buttons.press('ovh.fctl.prim-1')      as if clicked;  FG.buttons.list(): every one there is;  .log: the last 200
//     addEventListener('flightgame:button', (e) => e.detail.id)
import * as THREE from 'three';
// (the same panels.js as src/cockpit3d.js: the same ?v=)
const { MODULES, LIT, canvas, texture, annTest, annDim } = await import(`./panels.js${new URL(import.meta.url).search}`);

// ---------- the register ----------
const heard = {}, known = {};
const B = FG.buttons = {
  state: {}, log: [],
  on(id, fn) { (heard[id] ||= new Set()).add(fn); return () => heard[id].delete(fn); },
  list: () => Object.values(known).map(({ id, label, kind, works }) => ({ id, label, kind, works })),
  press(id, o = {}) { const k = known[id]; if (!k) return false; k.press({ fx: 1, fy: -1, button: 0, ...o }); return true; },
};
const slot = (id) => (B.state[id] ||= { n: 0, on: false, at: null, t: 0 });
function register(c) {
  const s = slot(c.id);
  s.n++; s.t = Date.now(); s.on = c.isOn(); s.at = c.value();
  B.log.push({ id: c.id, n: s.n, on: s.on, at: s.at, t: s.t });
  if (B.log.length > 200) B.log.shift();
  for (const k of [c.id, '*']) for (const fn of heard[k] || []) { try { fn(s, c.id); } catch (e) { console.error('buttons:', c.id, e); } }
  window.dispatchEvent(new CustomEvent('flightgame:button', { detail: { id: c.id, ...s } }));
}

// ---------- the controls' shapes, millimetres ----------
// pb: a pushbutton (g: under a guard of that colour), rp: a small round one, key: a flat key, fire: a FIRE pushbutton,
// sel: a selector with its positions, dim: a knob without them (0 … 1), tog: a toggle (its first position up),
// win: a number window (nothing to press unless `use` has something)
const pb = (x, y, label, o = {}) => ({ k: 'pb', x, y, w: 17.5, h: 17.5, label, ...o });
const rp = (x, y, label, o = {}) => ({ k: 'rp', x, y, w: 11, h: 11, label, ...o });
const key = (x, y, text, o = {}) => ({ k: 'key', x, y, w: 12, h: 8.5, label: text, text, ...o });
const sel = (x, y, label, opts, o = {}) => ({ k: 'sel', x, y, w: 21, h: 21, label, opts, ...o });
const dim = (x, y, label, o = {}) => ({ k: 'dim', x, y, w: 17, h: 17, label, ...o });
// rkey: a flat round key; roll: a scroll wheel; body: something solid that is pressed (a hand rest's ball, the handset)
const rkey = (x, y, text, o = {}) => key(x, y, text, { w: 10.5, h: 10.5, round: true, ...o });
const roll = (x, y, label, o = {}) => ({ k: 'roll', x, y, w: 10, h: 26, label, ...o });
const solid = (what, x, y, o = {}) => ({ k: 'solid', what, x, y, w: 0, h: 0, ...o });
const tog = (x, y, label, opts, o = {}) => ({ k: 'tog', x, y, w: 13, h: 24, label, opts, ...o });
const fire = (x, y, name, o = {}) => ({ k: 'fire', x, y, w: 52, h: 34, label: `${name} FIRE`, name, ...o });
const win = (x, y, w, h, o) => ({ k: 'win', x, y, w, h, label: o.label || '', ...o });
// what is only printed: a line (green: a system's flow), a frame, words, a coloured name bar
const line = (pts, col = '#e9edf1', w = 0.7) => ({ k: 'line', pts, col, lw: w });
const flow = (...pts) => line(pts, '#35d45c', 1.6);
const frame = (x, y, w, h) => ({ k: 'frame', x, y, w, h });
const text = (x, y, t, size = 3.4, col = '#eef2f6') => ({ k: 'text', x, y, t, size, col });
const bar = (x, y, t, col) => ({ k: 'bar', x, y, t, col });
const U = (mod, tip, i) => ({ mod, tip, i });

// ---------- the panels ----------
// [id, the surface it lies on, x, y, w, h (from the surface's top left corner), what is on it (the same corner)]
// Overhead: seen from below, aft at the top, the captain's side left. Pedestal: front at the top.
const RED = 0x8e1f18, BLACK = 0x17191c, YELLOW = 0xc79a1a;
const ONOFF = ['ON', 'OFF'];
export function plates(nEng) {
  const n4 = nEng > 2, E = [...Array(nEng).keys()];
  const P = [];
  const add = (id, surf, x, y, w, h, items, o = {}) => P.push({ id, surf, x, y, w, h, items: items.flat(9).filter(Boolean), ...o });

  // ----- overhead, left column -----
  add('ovh.capt-pwr', 'ovh', 14, 2, 164, 66, [text(82, 12, 'CAPT EQPT POWER SUPPLY'),
    ['OIS', 'HUD', 'EFB', 'RMP 1', 'PC PWR'].map((l, i) => rp(38 + i * 27, 44, l, { w: 14 }))]);
  add('ovh.cabin', 'ovh', 14, 70, 164, 128, [text(96, 82, 'CABIN'),
    pb(113, 143, 'PAX SYS', {}), pb(147, 143, 'COMMERCIAL', { use: U('elec', 'GALY') }),
    pb(80, 181, 'GALLEY'), pb(113, 181, 'PAX SEATS'), pb(147, 181, 'CAB LT'), pb(42, 143, 'CKPT DOOR')]);
  add('ovh.adirs', 'ovh', 14, 200, 164, 124, [text(96, 206, 'ADIRS'), line([[20, 206], [82, 206]]), line([[110, 206], [172, 206]]),
    [45, 96, 147].map((x, i) => { const k = [0, 2, 1][i]; return [pb(x, 232, `ADR ${k + 1}`, { use: U('adirs', `ADR ${k + 1}`) }), sel(x, 281, `IR ${k + 1}`, ['OFF', 'NAV', 'ATT'], { use: U('adirs', `IR ${k + 1} MODE`) }),
      { k: 'lamp', x, y: 309, w: 14, h: 6, use: U('adirs', `IR ${k + 1}: FAULT`) }]; })]);
  add('ovh.fctl', 'ovh', 14, 326, 164, 54, [text(96, 333, 'F/CTL'),
    [['PRIM 1', 45], ['PRIM 3', 76], ['SEC 1', 120], ['SEC 3', 151]].map(([l, x]) => pb(x, 359, l, { g: BLACK, leg: 'OFF' }))]);
  add('ovh.emer', 'ovh', 14, 382, 164, 92, [text(126, 390, 'EMER ELEC'), line([[106, 386], [106, 470]]), text(60, 390, 'EVAC'),
    pb(124, 412, 'RAT MAN ON', { g: RED, use: U('emerElec', 'EMER ELEC PWR MAN ON') }), pb(155, 412, 'EMER GEN', { g: RED }),
    pb(124, 452, 'GEN 1 LINE', { use: U('emerElec', 'GEN 1 LINE') }), pb(155, 452, 'STBY INV'),
    pb(45, 412, 'EVAC CMD', { g: RED, use: U('evac', 'EVAC COMMAND') }), rp(80, 412, 'HORN OFF', { w: 11 }), tog(45, 455, '', ['CAPT', 'CAPT & PURS']), pb(80, 452, 'RCDR', { use: U('rcdr', 'RCDR GND CTL') })]);
  add('ovh.oxy', 'ovh', 14, 476, 164, 92, [text(96, 484, 'OXYGEN'),
    pb(42, 508, 'MASK MAN ON', { g: RED, use: U('oxygen', 'MASK MAN ON') }), pb(80, 508, 'PASSENGER'), pb(116, 508, 'CREW SUPPLY', { use: U('oxygen', 'CREW SUPPLY') }), pb(152, 508, 'HI ALT LDG'),
    pb(42, 546, 'MAN ON', { g: BLACK }), pb(80, 546, 'TMR RESET'), tog(134, 547, 'EMER EXIT LT', ['ON', 'ARM', 'OFF'], { use: U('signs', 'EMER EXIT LT') })]);
  add('ovh.calls', 'ovh', 14, 570, 164, 78, [text(110, 578, 'CALLS'),
    [['MECH', U('calls', 'MECH')], ['FWD'], ['MID'], ['AFT'], ['ALL', U('calls', 'ALL')], ['PURS'], ['REST'], ['EMER']].map(([l, use], i) => rp(76 + (i % 4) * 26, 598 + Math.floor(i / 4) * 27, l, { use, ...(l === 'EMER' ? { col: RED } : {}) })),
    dim(38, 606, 'AUDIO')]);
  add('ovh.wiper-l', 'ovh', 14, 650, 164, 70, [sel(60, 690, 'WIPER CAPT', ['OFF', 'SLOW', 'FAST'], { use: U('wiper', '', 0) }), rp(118, 688, 'RAIN RPLNT'), rp(150, 688, 'WASH')]);

  // ----- overhead, middle column -----
  add('ovh.dome', 'ovh', 180, 2, 378, 122, [{ k: 'light', x: 370, y: 62, w: 38, h: 50 }, sel(232, 64, 'STORM LT', ONOFF), sel(508, 64, 'STBY COMPASS', ONOFF, { use: U('intLt', 'ICE IND') })]);
  {
    const items = [frame(198, 131, 344, 94), text(191, 178, ''), { k: 'vtext', x: 191.5, y: 178, t: 'FIRE' }, { k: 'vtext', x: 548.5, y: 178, t: 'FIRE' }];
    const at = n4 ? [228, 292, 448, 512] : [245, 495];
    E.forEach((i) => { const x = at[i];
      items.push(fire(x, 165, `ENG ${i + 1}`, { use: U('fire', `ENG ${i + 1} FIRE`), ...(n4 ? { w: 44 } : {}) }));
      [0, 1].forEach((b) => items.push(pb(x + (b ? 1 : -1) * (n4 ? 14 : 22), 211, `AGENT ${b + 1}`, { id: `eng-${i + 1}-agent-${b + 1}`, ...(n4 ? { w: 16 } : {}), use: U('fire', `ENG ${i + 1} AGENT ${b + 1}`) }))); });
    items.push(fire(370, 165, 'APU', { use: U('fire', 'APU FIRE'), ...(n4 ? { w: 44 } : {}) }), pb(n4 ? 386 : 420, 211, 'AGENT', { id: 'apu-agent', use: U('fire', 'APU AGENT'), ...(n4 ? { w: 16 } : {}) }), rp(n4 ? 352 : 308, 211, 'TEST', { use: U('fire', 'FIRE TEST'), w: 13 }));
    add('ovh.fire', 'ovh', 180, 126, 378, 104, items);
  }
  {
    const hyd = n4
      ? [[244, 'GREEN ENG 1 PUMP', '1'], [324, 'BLUE ENG 2 PUMP', '2'], [416, 'YELLOW ENG 3 PUMP', '3'], [496, 'GREEN ENG 4 PUMP', '4']]
      : [[256, 'GREEN ENG 1 PUMP', '1', 'GREEN'], [324, null, '1', 'YELLOW'], [420, null, '2', 'GREEN'], [488, 'YELLOW ENG 2 PUMP', '2', 'YELLOW']];
    add('ovh.hyd-fuel', 'ovh', 180, 232, 378, 170, [frame(202, 236, 336, 52), frame(202, 290, 336, 108), { k: 'vtext', x: 191.5, y: 262, t: 'HYD' }, { k: 'vtext', x: 548.5, y: 262, t: 'HYD' }, { k: 'vtext', x: 191.5, y: 345, t: 'FUEL' }, { k: 'vtext', x: 548.5, y: 345, t: 'FUEL' },
      hyd.map(([x, use, e, sys]) => { const nm = sys || (use || '').split(' ')[0]; return [bar(x, 242, nm, { GREEN: '#35d45c', YELLOW: '#ffb400', BLUE: '#4aa8ff' }[nm]), pb(x - 13, 272, `ENG ${e} PMP`, { id: `${nm}-eng-${e}`, use: use && U('hyd', use) }), pb(x + 13, 272, 'DISC', { id: `${nm}-disc-${e}`, g: RED })]; }),
      flow([240, 306], [240, 326], [326, 326], [326, 303], [410, 303]), flow([326, 326], [410, 326], [410, 303]), flow([410, 326], [500, 326], [500, 306]), flow([306, 326], [306, 336]), flow([434, 326], [434, 336]),
      pb(347, 318, 'X FEED', { use: U('fuel', 'X FEED') }), pb(389, 311, 'X FEED 2'),
      pb(226, 350, 'L MAIN', { use: U('fuel', 'L TK PUMP 1') }), pb(252, 350, 'L STBY', { use: U('fuel', 'L TK PUMP 2') }), pb(305, 350, 'CTR L', { use: U('fuel', 'CTR TK PUMP 1') }), pb(370, 350, 'JETTISON', { g: BLACK }),
      pb(433, 350, 'CTR R', { use: U('fuel', 'CTR TK PUMP 2') }), pb(486, 350, 'R MAIN', { use: U('fuel', 'R TK PUMP 1') }), pb(512, 350, 'R STBY', { use: U('fuel', 'R TK PUMP 2') }),
      flow([228, 366], [228, 385], [241, 385]), flow([269, 385], [284, 385], [284, 366]), flow([454, 366], [454, 385], [467, 385]), flow([495, 385], [510, 385], [510, 366]),
      pb(255, 384, 'CTR FEED', { id: 'ctr-feed-l', g: BLACK, use: U('fuel', 'MODE SEL') }), pb(481, 384, 'CTR FEED', { id: 'ctr-feed-r', g: BLACK }), pb(370, 384, 'REFUEL')]);
  }
  {
    // (the generators under their red guards, with each engine's drive)
    const gx = n4 ? [229, 307, 429, 507] : [229, 507];
    const gens = n4 ? E.map((i) => [gx[i], `GEN ${i + 1}`, `GEN ${i + 1}`]) : [[229, 'GEN 1A', 'GEN 1'], [307, 'GEN 1B', null], [429, 'GEN 2A', null], [507, 'GEN 2B', 'GEN 2']];
    const bx = n4 ? [250, 322, 418, 490] : [266, 471];
    add('ovh.elec-air', 'ovh', 180, 404, 378, 212, [frame(202, 409, 336, 104), frame(202, 517, 336, 96), { k: 'vtext', x: 191.5, y: 460, t: 'ELEC' }, { k: 'vtext', x: 548.5, y: 460, t: 'ELEC' }, { k: 'vtext', x: 191.5, y: 565, t: 'AIR' }, { k: 'vtext', x: 548.5, y: 565, t: 'AIR' },
      [['BAT 1', 223, 'BAT 1'], ['EMER 1', 253], ['EMER 2', 283], ['BAT 2', 313, 'BAT 2'], ['BUS TIE', 370, 'BUS TIE'], ['APU GEN', 407, 'APU GEN'], ['EXT 1', 441, 'EXT PWR'], ['EXT 2', 470], ['GALLEY', 500], ['REMOTE', 525]].map(([l, x, use]) => pb(x, 432, l, { use: use && U('elec', use) })),
      flow([229, 474], [229, 458], [352, 458]), flow([388, 458], [507, 458], [507, 474]), flow([307, 458], [307, 474]), flow([429, 458], [429, 474]), flow([268, 458], [268, 474]), flow([468, 458], [468, 474]),
      pb(370, 460, 'AC ESS'),
      gens.map(([x, l, use]) => [pb(x - 12, 490, 'DRIVE', { id: `drive-${l}`, g: RED }), pb(x + 12, 490, l, { use: use && U('elec', use) })]),
      pb(268, 492, 'BUS 1'), pb(347, 492, 'TR 1'), pb(390, 492, 'TR 2'), pb(468, 492, 'BUS 2'),
      flow([266, 546], [266, 586]), flow([266, 565], [471, 565]), flow([471, 546], [471, 586]), flow([342, 565], [342, 586]),
      pb(238, 540, 'HOT AIR 1'), pb(500, 540, 'HOT AIR 2'),
      sel(308, 545, 'PACK FLOW', ['LO', 'NORM', 'HI']), dim(370, 545, 'CKPT'), sel(430, 545, 'X BLEED', ['CLOSE', 'AUTO', 'OPEN']), dim(389, 594, 'CABIN'),
      pb(238, 594, 'PACK 1', { use: U('air', 'PACK 1') }), pb(n4 ? 370 - 16 : 342, 594, 'APU BLEED', { use: U('air', 'APU BLEED') }), pb(526, 540, 'RAM AIR', { g: BLACK }), pb(n4 ? 518 : 500, 594, 'PACK 2', { use: U('air', 'PACK 2') }),
      E.map((i) => pb(n4 ? [266, 294, 428, 470][i] : bx[i], 594, `ENG ${i + 1} BLEED`, { use: U('air', `ENG ${i + 1} BLEED`) }))]);
  }
  add('ovh.lights', 'ovh', 180, 618, 378, 102, [text(238, 626, 'ANTI ICE'), text(438, 626, 'CABIN PRESS'),
    pb(203, 646, 'WING', { use: U('antiIce', 'WING ANTI ICE') }), E.map((i) => pb((n4 ? [226, 247, 268, 289] : [233, 260])[i], 646, `ENG ${i + 1}`, { ...(n4 ? { w: 16 } : {}), id: `anti-ice-${i + 1}`, use: U('antiIce', `ENG ${i + 1} ANTI ICE`) })), pb(n4 ? 314 : 292, 646, 'PROBE', { use: U('antiIce', 'PROBE') }),
    pb(350, 646, 'MODE SEL', { use: U('air', 'CAB PRESS MODE SEL') }), tog(384, 648, 'MAN V/S', ['UP', '', 'DN'], { use: U('air', 'MAN V/S') }), dim(418, 648, 'LDG ELEV'), pb(452, 646, 'CAB ALT'), dim(488, 648, 'OUTFLOW'), pb(526, 646, 'DITCHING', { g: BLACK, use: U('air', 'DITCHING') }),
    line([[186, 668], [552, 668]]), text(250, 674, 'EXT LT'), text(478, 674, 'INT LT'),
    [['STROBE', 200, 'STROBE'], ['BEACON', 224, 'BEACON'], ['WING', 248, 'WING'], ['NAV', 272, 'NAV&LOGO'], ['TURN OFF', 296, 'RWY TURN OFF'], ['LAND', 320, 'LAND'], ['NOSE', 344, 'NOSE']].map(([l, x, u]) => tog(x, 700, l, u === 'STROBE' ? ['ON', 'AUTO', 'OFF'] : u === 'LAND' ? ['ON', 'OFF', 'RET'] : u === 'NOSE' ? ['T.O', 'TAXI', 'OFF'] : ONOFF, { id: `ext-lt-${l}`, use: U('extLt', `${u} light`) })),
    pb(372, 687, 'APU MASTER', { h: 13, id: 'apu-master', use: U('apu', 'APU MASTER') }), pb(372, 708, 'APU START', { h: 13, id: 'apu-start', use: U('apu', 'APU START') }),
    tog(404, 700, 'BELTS', ONOFF, { use: U('signs', 'SEAT BELTS') }), tog(430, 700, 'NO SMOKE', ONOFF, { use: U('signs', 'NO SMOKING') }),
    dim(458, 700, 'INTEG', { use: U('intLt', 'OVHD INTEG') }), dim(484, 700, 'FLOOD', { use: U('intLt', 'FLOOD') }), tog(511, 700, 'DOME', ['BRT', 'DIM', 'OFF'], { use: U('intLt', 'DOME') }), tog(537, 700, 'ANN LT', ['TEST', 'BRT', 'DIM'], { use: U('intLt', 'ANN LT') })]);

  // ----- overhead, right column -----
  add('ovh.fo-pwr', 'ovh', 560, 2, 146, 66, [text(633, 12, 'F/O EQPT POWER SUPPLY'), ['OIS', 'HUD', 'EFB', 'RMP 2', 'PC PWR'].map((l, i) => rp(581 + i * 26, 44, l, { w: 14 }))]);
  add('ovh.cvr', 'ovh', 560, 70, 146, 58, [text(633, 78, 'CVR'), rp(584, 104, 'TEST'), { k: 'jack', x: 633, y: 104, w: 28, h: 28 }, rp(684, 104, 'ERASE')]);
  add('ovh.gpws', 'ovh', 560, 130, 146, 138, [text(633, 176, 'SURV'), line([[566, 169], [700, 169]]), pb(590, 148, 'ELMT'), pb(626, 148, 'CREW REST'),
    pb(584, 200, 'TAWS SYS', { use: U('gpws', 'GPWS SYS') }), pb(617, 200, 'TERR SYS', { use: U('gpws', 'GPWS TERR') }), pb(650, 200, 'G/S MODE', { use: U('gpws', 'G/S MODE') }), pb(683, 200, 'FLAP MODE', { use: U('gpws', 'FLAP MODE') }),
    pb(584, 244, 'LDG FLAP 3', { use: U('gpws', 'LDG FLAP 3') }), pb(617, 244, 'TCAS'), pb(650, 244, 'WXR'), pb(683, 244, 'TERR STBY')]);
  add('ovh.elec-pumps', 'ovh', 560, 270, 146, 54, [text(633, 276, 'HYD ELEC PUMPS'),
    pb(584, 303, 'GREEN A', { g: BLACK, use: n4 ? null : U('hyd', 'BLUE ELEC PUMP') }), pb(614, 303, 'GREEN B', { use: U('hyd', 'PTU') }), pb(652, 303, 'YELLOW A', { g: BLACK, use: U('hyd', 'YELLOW ELEC PUMP') }), pb(682, 303, 'YELLOW B', { use: n4 ? U('hyd', 'BLUE ELEC PUMP') : null })]);
  add('ovh.fctl-r', 'ovh', 560, 326, 146, 54, [text(633, 333, 'F/CTL'), pb(584, 359, 'PRIM 2', { g: BLACK, leg: 'OFF' }), pb(616, 359, 'SEC 2', { g: BLACK, leg: 'OFF' }), pb(682, 359, 'FCDC')]);
  add('ovh.cargo-air', 'ovh', 560, 382, 146, 128, [text(633, 389, 'CARGO AIR COND'), line([[614, 400], [614, 504]]), line([[656, 400], [656, 504]]),
    pb(588, 412, 'FWD ISOL'), pb(635, 412, 'BULK HTR'), pb(681, 412, 'AFT ISOL'), dim(588, 458, 'FWD TEMP'), dim(681, 458, 'AFT TEMP'), pb(635, 450, 'BULK ISOL'), pb(588, 494, 'FWD COOL', { h: 13 }), pb(681, 494, 'AFT COOL', { h: 13 }), pb(635, 490, 'VENT')]);
  add('ovh.cargo-smoke', 'ovh', 560, 512, 146, 104, [text(633, 519, 'CARGO SMOKE'),
    pb(582, 547, 'FWD AGENT', { g: RED }), pb(614, 547, 'DISCH 1'), pb(651, 547, 'AFT AGENT', { g: RED }), pb(683, 547, 'DISCH 2'),
    ['AVNCS', 'COOLG', 'EXTRACT', 'CAB FANS'].map((l, i) => pb(582 + i * 33.6, 594, l))]);
  add('ovh.vent', 'ovh', 560, 618, 146, 50, [pb(582, 645, 'OVBD VLV', { g: BLACK }), pb(616, 645, 'BLOWER', { g: BLACK }), pb(650, 645, 'FUEL PNL'), pb(684, 645, 'WINDOW HT')]);
  add('ovh.wiper-r', 'ovh', 560, 670, 146, 50, [sel(650, 698, 'WIPER F/O', ['OFF', 'SLOW', 'FAST'], { use: U('wiper', '', 1) }), rp(584, 696, 'RAIN RPLNT'), rp(612, 696, 'WASH')]);

  // ----- the pedestal's front: the two keyboard and cursor units (KCCU) either side of the thrust levers, the radio
  // panels behind them, the engine and ECAM panel between those. `go`: what a key does (run below: k: the flight
  // management pages' scratchpad, f: one of their pages, m: the screen itself, r0 r1 r2: a radio panel) -----
  add('ped.body', 'fore', 0, 0, 520, 402, [solid('fore', 260, 200)], { bare: true });
  for (const i of [0, 1]) {
    // (both keyboards the same way round, the hand rest outboard, the number pad inboard)
    const d = i ? 322 : 0, X = (x) => x + d, fk = (x, y, t, go, o = {}) => key(X(x), y, t, { w: 15.5, h: 11, go, ...o });
    const N = (k) => X(i ? 31 + k * 14.5 : 137 + k * 14), at = (x) => (i ? 512 - (x - 8) : x);
    const small = ['OIS', 'ND', 'MFD', 'MAIL\nBOX'];
    add(`ped.kccu-${i + 1}`, 'fore', i ? 336 : 8, 6, 176, 208, [
      fk(28, 21, 'ESC', 'k:ESC', { id: 'esc' }), fk(28, 36.5, 'CLR\nINFO', 'k:CLR', { id: 'clr-info', w: 16 }),
      [['▲', 50, 20], ['◀', 41.5, 29], ['▶', 58.5, 29], ['▼', 50, 38]].map(([t, x, y], k) => key(X(x), y, t, { w: 8.5, h: 7.5, id: ['up', 'left', 'right', 'down'][k], go: `f:${'↑←→↓'[k]}` })),
      [['DIR', 'f:DIR'], ['PERF', 'f:PERF'], ['INIT', 'f:INIT'], ['NAV\nAID', 'f:RAD NAV'], ['C/L\nMENU', 'm:CL']].map(([t, go], k) => fk(73.5 + k * 18, 21, t, go)),
      [['F-PLN', 'f:F-PLN'], ['DEST', 'f:AIRPORT'], ['SEC\nINDEX', 'f:SEC F-PLN'], ['SURV', 'm:SURV'], ['ATC\nCOM', 'f:ATC COMM'], ['', null]].map(([t, go], k) => fk(73.5 + k * 18, 36.5, t, go, t ? {} : { id: 'spare-1', w: 10, x: X(161) })),
      [...'QWERTYUIOP'].map((t, k) => key(X(23.5 + k * 14.2), 53.5, t, { w: 11.5, h: 11, go: `k:${t}` })), key(X(165.5), 53.5, '←', { w: 12, h: 11, id: 'back', go: 'k:CLR' }),
      [...'ASDFGHJKL'].map((t, k) => key(X(30.5 + k * 14.2), 69.5, t, { w: 11.5, h: 11, go: `k:${t}` })), key(X(160), 69.5, 'NOTE\nPAD', { w: 15, h: 11 }),
      [...'/ZXCVBNM'].map((t, k) => key(X(23.5 + k * 14.2), 85.5, t, { w: 11.5, h: 11, id: t === '/' ? 'slash' : t, go: `k:${t}` })), key(X(140), 85.5, 'SPACE', { w: 15.5, h: 11, go: 'k:SP' }), key(X(159), 85.5, 'ENT', { w: 15.5, h: 11, ring: true, go: 'm:ENT' }),
      // the display's keys, the scroll wheel, the hand rest with its ball
      small.map((t, k) => key(at(24 + k * 14.4), 104, t, { w: 12, h: 10.5, go: t === 'MFD' ? 'm:MFD' : null })), line([[at(18), 111.5], [at(74), 111.5]], '#e9edf1', 1),
      ['', '◀◀', '▶▶'].map((t, k) => key(at(31 + k * 14.4), 118.5, t, { w: 12, h: 9, id: ['spare-2', 'prev', 'next'][k], go: k ? `f:${k > 1 ? '↓' : '↑'}` : null })),
      line([[at(76), 111.5], [at(85), 97.5], [at(124), 97.5], [at(128), 186], [at(176), 186]], '#c9b9a4', 0.6),
      roll(at(97), 112, 'Scroll wheel', { id: 'scroll', go: 'f:↑↓' }),
      solid('rest', at(62), 171, { w: 104, h: 80 }), solid('ball', at(66), 149, { id: 'ball', label: 'Trackball: the flight management pages large, to type on the keyboard (Y)', can: true, w: 26, h: 26, go: 'm:BIG' }),
      // the number pad and the keys under it
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '+/-'].map((t, k) => rkey(N(k % 3), 104 + Math.floor(k / 3) * 12.8, t, { id: t === '.' ? 'dot' : t === '+/-' ? 'sign' : t, go: `k:${t}` })),
      [['SPACE', 'k:SP', 157], ['', null, 157], ['', null, 170], ['', null, 170], ['', null, 181], ['', null, 181], ['KBD', 'm:BIG', 197], ['ESC', 'k:ESC', 197]].map(([t, go, y], k) => key(N(0) + 4.5 + (k % 2) * 18.5, y, t, { w: 16, h: 9.5, id: `pad-${k + 1}${t ? `-${t}` : ''}`, go })),
      line([[N(0) - 4, 189], [N(2) + 5, 189]], '#e9edf1', 1), text(N(2) + (i ? 0 : 1), 193 + 13, `KCCU ${i + 1}`, 2.6)]);
  }
  add('ped.thrust', 'fore', 186, 0, 148, 250, [solid('quadrant', 260, 120, { nEng }), ...E.map((i) => solid('thrust', 260 + (n4 ? [-32, -11, 11, 32] : [-19.5, 19.5])[i], 108, { lever: 'thrust', i, wide: n4 ? 18 : 35 })),
    ...['TOGA', 'FLX/MCT', 'CL', '', '0', 'REV'].map((t, k) => text(196 + (k % 3) * 24, 20 + Math.floor(k / 3) * 10, t, 5))], { bare: true });
  const rmp = (i, surf, x0, y0, sy) => {
    const Y = (y) => y0 + y * sy, X = (x) => x0 + x, r = (k) => `r${i}:${k}`, C = [20.4, 37, 53.4], K = [69.3, 83.5, 97.7];
    const tx = (x, y, l, o) => key(X(x), Y(y), 'CALL', { w: 14, h: 10.5, call: true, id: `call-${l}`, label: `${l}: transmit`, ...o });
    const rx = (x, y, l) => dim(X(x), Y(y), l, { id: `vol-${l}`, w: 11, h: 11, small: true, black: true, bare: true });
    add(`ped.rmp-${i + 1}`, surf, x0, y0, 146, 176 * sy, [
      ['VHF', 'HF', 'TEL', 'SQWK', '', 'MENU', 'NAV'].map((l, k) => key(X(25 + k * 16.25), Y(8.5), l, { w: 14, h: 8.5, id: l ? `page-${l}` : 'spare', go: l && r(l) })),
      { k: 'bezel', x: X(77), y: Y(56), w: 102, h: 54 * sy + 7 }, { k: 'win', x: X(77), y: Y(56), w: 94, h: 54 * sy, label: `RMP ${i + 1}`, rmp: i },
      [0, 1, 2].map((k) => [rkey(X(11), Y(33 + k * 15.5), '●', { w: 9.5, h: 9.5, id: `l${k + 1}`, label: `RMP left key ${k + 1}: on the VHF page the standby frequency becomes the active one`, go: r(`L${k + 1}`) }), key(X(133), Y(33 + k * 15.5), '—', { w: 11, h: 9.5, id: `r${k + 1}`, label: `RMP right key ${k + 1}: on the VHF page this standby frequency to type in`, go: r(`R${k + 1}`) })]),
      key(X(11), Y(77), 'MSG\nCLR', { w: 11.5, h: 10, id: 'msg-clr', go: r('CLR') }), key(X(133), Y(77), 'RST', { w: 11.5, h: 10, tc: '#f29a3a', go: r('RST') }),
      ['VHF1', 'HF1', 'TEL1'].map((l, k) => [tx(C[k], 92, l, k ? {} : { use: U('rmp', 'VHF1: tune', Math.min(i, 1)) }), text(X(C[k]), Y(99.6), l, 2.9), rx(C[k], 107.5, l)]),
      ['VHF2', 'HF2', 'TEL2'].map((l, k) => [tx(C[k], 123, l, k ? {} : { use: U('rmp', 'VHF2: tune', Math.min(i, 1)) }), text(X(C[k]), Y(130.6), l, 2.9), rx(C[k], 138.5, l)]),
      tx(C[0], 151.5, 'VHF3', { use: U('rmp', 'VHF3: tune', Math.min(i, 1)) }), text(X(C[0]), Y(159), 'VHF3', 2.9), rx(C[0], 167, 'VHF3'), key(X(C[2]), Y(151.5), '', { w: 14, h: 10.5, id: 'spare-2' }), rx(C[2], 166, 'AUX'),
      { k: 'plabel', x: X(C[1]), y: Y(150), t: 'INT' }, tog(X(C[1]), Y(158), 'INT/RAD', ['INT', '', 'RAD'], { w: 10, h: 14, bare: true }), { k: 'plabel', x: X(C[1]), y: Y(168), t: 'RAD' },
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'CLR'].map((l, k) => rkey(X(K[k % 3]), Y(93 + Math.floor(k / 3) * 11.6), l, { w: 10, h: 10, id: l === '.' ? 'dot' : l, go: r(l) })),
      dim(X(121), Y(95.5), 'BRT', { w: 13, h: 13, small: true, black: true, id: 'brt' }), key(X(112.5), Y(115), '↑', { w: 9, h: 9, id: 'up', go: r('UP') }), key(X(112.5), Y(127), '↓', { w: 9, h: 9, id: 'down', go: r('DN') }),
      key(X(128), Y(120), 'LOAD', { w: 14, h: 11, go: r('LOAD') }), key(X(126.5), Y(139.5), 'VOICE', { w: 14, h: 11 }), rx(126.5, 154.5, 'VOICE'),
      line([[X(136), Y(131.5)], [X(117), Y(131.5)], [X(117), Y(156)]], '#c9b9a4', 0.6),
      [['MECH', 'INT', 72.3], ['ATT', 'CAB', 88.6], ['', 'PA', 104.5]].map(([t, l, x]) => [key(X(x), Y(139.5), t, { w: 13.5, h: 10.5, id: `call-${l}`, label: `${l}: transmit`, call: !!t }), text(X(x), Y(147), l, 2.9), rx(x, 154.5, l)]),
      line([[X(65), Y(173)], [X(65), Y(162.5)], [X(96), Y(162.5)]], '#c9b9a4', 0.6),
      key(X(78), Y(168.8), 'STBY', { w: 15, h: 10, id: 'stby-rad-nav', label: 'STBY RAD NAV', green: true, go: r('STBY') }), text(X(91.5), Y(166.8), 'RAD', 2.6), text(X(91.5), Y(170.6), 'NAV', 2.6),
      sel(X(110.5), Y(168), '', ['ADF 1', 'ADF 2', 'LS', 'VOR 1', 'VOR 2', 'MKR'], { id: 'navaid', label2: 'Navaid to listen to', w: 11, h: 11, small: true, black: true, fine: true })]);
  };
  rmp(0, 'fore', 8, 217, 1); rmp(1, 'fore', 366, 217, 1);
  {
    // (the page keys as on the real one; EL/AC and EL/DC both call the electrics' page)
    const pages = [['ENG', 'ENG'], ['DOOR', 'DOOR'], ['WHEEL', 'WHEEL'], ['FUEL', 'FUEL'], ['EL/AC', 'ELEC'], ['EL/DC', 'ELEC'], ['HYD', 'HYD'], ['F/CTL', 'F/CTL'], ['APU', 'APU'], ['BLEED', 'BLEED'], ['COND', 'COND'], ['PRESS', 'PRESS']];
    const mx = n4 ? [181, 215, 307, 341] : [202, 320], K = { w: 15.5, h: 10 };
    add('ped.eng-ecam', 'fore', 156, 217, 208, 181, [
      E.map((i) => [{ k: 'plabel', x: mx[i] - (n4 ? 13 : 19), y: 256, t: 'ON' }, { k: 'plabel', x: mx[i] - (n4 ? 13 : 19), y: 283, t: 'OFF' }, tog(mx[i], 269, `ENG ${i + 1} MASTER`, ONOFF, { id: `master-${i + 1}`, w: 24, h: 28, big: true, num: String(i + 1), use: U('engPanel', `ENG MASTER ${i + 1}`) })]),
      text(260, 262, 'ENG START', 4.6), sel(260, 283, '', ['CRANK', 'NORM', 'IGN START'], { id: 'eng-start', big: true, w: 23, h: 23, use: U('engPanel', 'ENG MODE') }), line([[164, 300], [356, 300]]),
      E.map((i) => ({ k: 'lamp', x: (n4 ? [181, 215, 307, 341] : [231, 289])[i], y: n4 ? 292 : 290, w: 12, h: n4 ? 7 : 9, use: U('engPanel', `ENG ${i + 1}: FIRE`) })),
      rkey(178, 310, '✓', { w: 13, h: 13, id: 'check-l', label: 'ECAM: line done' }), rkey(345, 310, '✓', { w: 13, h: 13, id: 'check-r', label: 'ECAM: line done' }), roll(179, 338, 'ECAM: the marker up and down', { id: 'scroll-l', ring: true }), roll(345, 338, 'ECAM: the marker up and down', { id: 'scroll-r', ring: true }),
      key(216, 307, 'T.O\nCONFIG', { ...K, id: 'to-config', use: U('ecp', 'TO CONFIG') }), key(253, 318.5, 'DEFRD\nPROC', { ...K, id: 'defrd-proc' }), key(271.5, 318.5, 'ABN\nPROC', { ...K, id: 'abn-proc' }), key(307, 307, 'EMER\nCANC', { w: 20, h: 12.5, col: RED, id: 'emer-canc', use: U('ecp', 'EMER CANC') }),
      key(216, 330, 'RCL\nLAST', { ...K, id: 'rcl-last', use: U('ecp', 'RCL') }), key(307, 330, 'RCL\nALL', { ...K, id: 'rcl-all' }), key(243, 341.5, 'DISPCH', K), key(262, 341.5, 'STS', { ...K, ring: true, use: U('ecp', 'STS') }), key(281, 341.5, 'MORE', K),
      frame(198.5, 352, 139, 44.5), pages.map(([l, use], k) => key(234 + (k % 4) * 19.3, [360, 376, 389.5][Math.floor(k / 4)], l, { ...K, use: U('ecp', use) })),
      key(326, 360, 'VIDEO', K), key(210, 389.5, 'ALL', { ...K, use: U('ecp', 'ALL') }), dim(210, 369, 'SD', { w: 16, h: 16, bare: true, use: U('dispBright', 'LOWER DISP') }), text(210, 356.5, 'SD', 3), dim(326, 380, 'VIDEO BRT', { w: 18, h: 18, bare: true, two: true }),
      key(176, 374, 'CLEAR', { id: 'clear-l', w: 17, h: 11.5, ring: true, use: U('ecp', 'CLR') }), key(349, 374, 'CLEAR', { id: 'clear-r', w: 17, h: 11.5, ring: true, use: U('ecp', 'CLR') })]);
  }
  // ----- the pedestal behind the step -----
  add('ped.tail', 'aft', 0, 0, 460, 440, [solid('aft', 230, 220)], { bare: true });
  add('ped.spd-brk', 'aft', 10, 3, 148, 82, [text(74, 42, 'SPEED', 4.4), text(74, 48, 'BRAKE', 4.4), pb(41, 23, 'EMER DESCENT', { g: BLACK, h: 15 }), { k: 'slot', x: 123, y: 46, w: 13, h: 64 },
    frame(100, 5.5, 46, 6), text(123, 8.6, 'GND SPLRS    ARMED', 2.8), ...[-1, 1].map((d) => line([[123 + d * 11, 22], [123 + d * 11, 70]], '#e9edf1', 0.6)), ['RET', '', '1/2', '', 'FULL'].map((l, i) => [-1, 1].map((d) => [line([[123 + d * 11, 22 + i * 12], [123 + d * 13.5, 22 + i * 12]], '#e9edf1', 0.6), text(123 + d * 18.5, 22 + i * 12, l, 3)])),
    solid('sb', 123, 46, { lever: 'sb' })]);
  add('ped.surv', 'aft', 160, 3, 140, 82, [text(228, 7, 'TCAS', 3.6), text(184, 6, 'WXR', 3.4), text(275, 6, 'WXR', 3.4), line([[201, 5], [201, 83]]), line([[258, 5], [258, 83]]), line([[203, 29.5], [256, 29.5]]), line([[203, 51.5], [256, 51.5]]),
    [['c', 184, 'CAPT'], ['f', 275, 'F/O']].map(([w, x, who]) => [{ k: 'vtext', x: x + (w === 'c' ? -18 : 18), y: 44, t: who, size: 3.4 }, dim(x, 20, 'ELEVN', { id: `elevn-${w}`, small: true, w: 16, h: 16 }), dim(x, 44.5, 'GAIN', { id: `gain-${w}`, small: true, w: 16, h: 16 }), dim(x, 69, 'VD AZIM', { id: `vd-azim-${w}`, small: true, w: 16, h: 16 })]),
    key(212, 15, 'ABV', { w: 14, h: 9.5, tcas: 'ABV', go: 'x:ABV' }), key(212, 25.5, 'BLW', { w: 14, h: 9.5, tcas: 'BLW', go: 'x:BLW' }), key(247, 18.5, '', { w: 15, h: 10.5, id: 'spare', ring: true }),
    text(229, 33.5, 'G/S MODE', 2.9), pb(229, 42.5, '', { id: 'gs-mode', g: BLACK, w: 15, h: 10.5, use: U('gpws', 'G/S MODE') }),
    [['wxr', 60, 'WXR'], ['xpdr', 75.5, 'XPDR']].map(([w, y, t]) => [key(212, y, 'SYS1', { id: `${w}-sys1`, w: 15, h: 10, ring: true, green: true, go: `s:${w}1` }), text(229.5, w === 'wxr' ? y : y - 2, t, 2.9), key(247, y, 'SYS2', { id: `${w}-sys2`, w: 15, h: 10, ring: true, green: true, go: `s:${w}2` })]), text(229.5, 77.2, 'TCAS', 2.9)]);
  add('ped.flaps', 'aft', 302, 3, 148, 92, [text(425, 48, 'FLAPS', 4.4), { k: 'slot', x: 365, y: 49, w: 15, h: 78 }, solid('arcs', 365, 49), ['0', '1', '2', '3', 'FULL'].map((l, i) => [-1, 1].map((d) => text(365 + d * 14, 17 + i * 16, l, l.length > 1 ? 2.7 : 3.6))), solid('flaps', 365, 49, { lever: 'flaps' })]);
  add('ped.park-brk', 'aft', 10, 87, 290, 146, [line([[16, 146], [209, 146]]), line([[127, 146], [127, 229]]), line([[209, 93], [209, 229]]), line([[209, 134.5], [280, 134.5]]), line([[209, 184], [280, 184]]),
    text(66, 93.5, 'PARK BRK', 4), { k: 'arc', x: 53, y: 122, r: 25, a0: -Math.PI / 2, a1: 0 }, text(47, 98, 'OFF', 3), text(83.5, 122, 'ON', 3), sel(53, 122, 'PARK BRK', ['OFF', 'ON'], { park: true, w: 34, h: 70, tbar: true, angs: [Math.PI / 2, 0], bare: true }),
    text(105, 97.5, 'ACCU', 2.9), text(105, 101.2, 'REINFLATE', 2.9), rp(105, 111, '', { id: 'accu', label2: 'ACCU REINFLATE' }), { k: 'gauge', x: 162, y: 118.5, r: 23 },
    text(66, 152, 'L/G GRVTY EXTN', 3.6), { k: 'haz', x: 67, y: 188, w: 80, h: 58 }, pb(67, 188, 'L/G GRVTY EXTN', { id: 'lg-gravity', w: 42, h: 16, haz: true, leg: 'DOWN', bare: true }), ['RESET', 'OFF', 'DOWN'].map((l, i) => text(118, 171.5 + i * 14.2, l, 2.6)),
    text(168, 151.5, 'CKPT LT', 3.6), dim(147, 172, 'FLOOD LT', { above: true, use: U('intLt', 'FLOOD') }), dim(189, 172, 'INTEG LT', { above: true, use: U('intLt', 'OVHD INTEG') }), dim(147, 211, 'DOME LT', { above: true }), text(147, 225.5, 'STORM', 2.7), dim(189, 211, 'DU MASTER BRT', { above: true, use: U('dispBright', 'UPPER DISP') }),
    text(234, 94.5, 'PITCH TRIM', 3.6), roll(234, 115, 'PITCH TRIM', { w: 27, h: 28, wide: true }),
    text(236, 139.5, 'RUDDER TRIM', 3.6), sel(236, 164, '', ['NOSE L', '', 'NOSE R'], { id: 'rudder-trim', label2: 'RUDDER TRIM', big: true, w: 30, h: 30, spring: true }), rp(273, 165, 'RESET', { id: 'rudder-trim-reset', w: 10 }),
    text(243, 189, 'CKPT DOOR', 3.6), pb(222, 207, '', { id: 'ckpt-door', w: 16, h: 16, leg: 'OPEN' }), ['UNLOCK', 'NORM', 'LOCK'].map((l, i) => text(250, 200 + i * 7, l, 2.7)), tog(267, 207, 'COCKPIT DOOR', ['UNLOCK', 'NORM', 'LOCK'], { w: 14, h: 20, bare: true }), solid('hoop', 283, 207)], { decal: 'PULL & TURN', extra: 12 });
  add('ped.blank', 'aft', 302, 97, 148, 62, [], { latch: true });
  add('ped.printer', 'aft', 10, 235, 268, 124, [line([[36, 236], [36, 264], [252, 264], [252, 236]], '#4a525b', 0.8), ['ABORT', 'SLEW', 'TEST', 'STATUS'].map((l, i) => key(115 + i * 21, 249, l, { w: 14, h: 13, green: l === 'STATUS' }))]);
  add('ped.spacer', 'aft', 280, 235, 20, 124, []);
  rmp(2, 'aft', 303, 161, 1.125);
  add('ped.end', 'aft', 0, 362, 460, 78, [solid('cord', 80, 390), solid('handset', 233, 390, { id: 'handset', label: 'Handset', can: true, w: 206, h: 36 })], { bare: true });

  // ----- beside the screens -----
  add('main.switching', 'stripL', 1, 1, 90, 203, [{ k: 'placard', x: 46, y: 46, w: 60, h: 60 }, line([[8, 98], [84, 98]]),
    sel(46, 128, 'AIR DATA', ['CAPT', 'NORM', 'F/O'], { use: U('switching', 'AIR DATA') }), line([[8, 152], [84, 152]]), sel(46, 180, 'ATT HDG', ['CAPT', 'NORM', 'F/O'], { use: U('switching', 'ATT HDG') })]);
  add('main.brakes', 'stripR', 1, 1, 90, 96, [text(24, 9, 'A/SKID', 3), tog(24, 34, '', ONOFF, { id: 'a-skid', use: U('askid', 'A/SKID') }), pb(24, 78, 'BRK FANS', { h: 13 }), text(66, 9, 'AUTO BRK', 3), ['LO', 'MED', 'MAX'].map((l, i) => pb(66, 24 + i * 27, l, { id: `autobrk-${l}`, use: U('autobrk', `AUTO BRK ${l}`) }))]);
  for (const i of [0, 1]) add(`main.${i ? 'fo' : 'capt'}-lt`, i ? 'sideR' : 'sideL', 1, 1, 74, 203, [frame(40, 22, 32, 92),
    dim(21, 42, 'PFD', { use: U('bright', 'PFD', i) }), dim(21, 88, 'ND', { use: U('bright', 'ND', i) }), tog(21, 140, 'ROLL OUT', ONOFF), dim(21, 182, 'CONSOLE', {}), tog(56, 46, 'OIS', ['NORM', 'ALT']), pb(56, 92, 'TERR', { use: U('bright', i ? 'F/O TERR' : 'CAPT TERR', i) }), pb(56, 140, 'KEYBD'), pb(56, 180, 'EFB')]);

  // ----- the glareshield's ends, from the EFIS panel outboard (gsR: x from its inner end; gsL mirrored) -----
  for (const i of [0, 1]) {
    const W = 565, X = (k, w = 0) => (i ? k : W - k - w), who = i ? 'fo' : 'capt';
    add(`gs.${who}-warn`, i ? 'gsR' : 'gsL', X(1, 50), 14, 50, 66, [pb(X(26), 34, '', { id: 'master-warn', w: 20, h: 20, use: U('warn', 'MASTER WARN', i) }), pb(X(26), 62, '', { id: 'master-caut', w: 20, h: 20, use: U('warn', 'MASTER CAUT', i) })]);
    add(`gs.${who}`, i ? 'gsR' : 'gsL', X(54, 506), 49, 506, 31, [pb(X(74), 66, 'SIDESTICK', { w: 15, h: 15 }), pb(X(100), 66, 'AUTOLAND', { w: 15, h: 15 }), rp(X(130), 66, 'CHRONO', { use: U('clock', 'CHR') }), rp(X(158), 66, 'ATC MSG'),
      dim(X(320), 67, 'MAP LT', { small: true }), dim(X(362), 67, 'FLOOD', { small: true }), pb(X(410), 66, 'PRED W/S', { w: 15, h: 15 }), dim(X(470), 67, 'READING', { small: true })]);
  }
  return P;
}

// ---------- a plate: its picture and its shape ----------
const T_ = 0.0035; // (how thick: the raised face)
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const FACE = { ovh: '#5c6671', fore: '#646d78', aft: '#646d78', stripL: '#646d78', stripR: '#646d78', sideL: '#646d78', sideR: '#646d78', gsL: '#4d5661', gsR: '#4d5661' };
const FONT = 'system-ui, sans-serif', PRESS = 0.0028;

// the A320-family control a `use` names
function finder(nEng) {
  const made = {};
  return (u) => {
    if (!u) return null;
    const k = `${u.mod}|${u.i || 0}`, m = (made[k] ||= MODULES[u.mod]({ kind: 'a350', nEng, i: u.i || 0 }));
    const c = (u.mod === 'ecp' && m.controls.find((q) => q.key === u.tip)) || m.controls.find((q) => String(typeof q.tip === 'function' ? q.tip() : q.tip || '').startsWith(u.tip));
    if (!c) console.warn('a350panels: no control', u.mod, u.tip);
    return c || null;
  };
}

// ---------- what the keys do ----------
// The deck's own state: what each half of the lower screen shows (FMS: the flight management pages, SURV: transponder,
// TCAS and terrain; src/cockpit3d.js draws them), the systems chosen on the SURV panel, the radio panels.
const A = FG.a350 = { mfd: ['FMS', 'SURV'], sys: { wxr: 1, xpdr: 1 }, rmp: [0, 1, 2].map(() => ({ page: 'VHF', typed: '', edit: false, stby: false })) };
const radio = () => (FG.systems && FG.systems.ready && FG.systems.ready() && FG.systems.S.radio) || null;
const rmpSel = (i) => { const R = radio(); return R ? R.rmp[Math.min(i, R.rmp.length - 1)].sel : 'VHF1'; };
// A frequency typed (118.1, 1181, 118100 …), or null: the airband's 118.000 to 136.990
const freqOf = (t) => { const d = t.replace('.', ''), f = Number(`${d.slice(0, 3)}.${d.slice(3) || '0'}`); return d.length >= 3 && f >= 118 && f < 136.995 ? f : null; };
// A radio panel's key. VHF page: a right key takes that row's standby frequency to type in, a left key makes the
// standby frequency the active one; SQWK page: four digits are the transponder's code, the third left key IDENT.
function rmpKey(i, k) {
  const u = A.rmp[i], R = radio(), set = FG.systems && FG.systems.set, j = Math.min(i, 1);
  if (!R) return;
  if (['VHF', 'HF', 'TEL', 'SQWK', 'MENU', 'NAV'].includes(k)) { u.page = k; u.typed = ''; u.edit = false; return; }
  if (k === 'STBY') { u.stby = !u.stby; return; }
  if (k === 'RST') { u.typed = ''; u.edit = false; u.page = 'VHF'; return; }
  if (u.page === 'VHF') {
    const enter = () => { const f = freqOf(u.typed); if (f) set('rmpFreq', f, j); u.typed = ''; };
    if (/^R[123]$/.test(k)) { set('rmpSel', `VHF${k[1]}`, j); u.typed = ''; }
    else if (/^L[123]$/.test(k)) { const was = rmpSel(i); set('rmpSel', `VHF${k[1]}`, j); if (u.typed && was === `VHF${k[1]}`) enter(); set('rmpXfer', undefined, j); set('rmpSel', was, j); u.typed = ''; }
    else if (k === 'UP' || k === 'DN') set('rmpTune', k === 'UP' ? 1 : -1, j);
    else if (k === 'LOAD') enter();
    else if (k === 'CLR') u.typed = u.typed.slice(0, -1);
    else if (/^[0-9.]$/.test(k)) { if (k === '.' ? u.typed.length === 3 : true) u.typed += k; if (u.typed.length === 3 && k !== '.') u.typed += '.'; if (u.typed.replace('.', '').length >= 6) enter(); }
  } else if (u.page === 'SQWK') {
    if (k === 'L3') set('ident');
    else if (k === 'L1') set('xpdrMode', R.xpdr.mode === 'AUTO' ? 'STBY' : 'AUTO');
    else if (k === 'CLR') u.typed = u.typed.slice(0, -1);
    else if (/^[0-7]$/.test(k)) { u.typed += k; if (u.typed.length === 4) { set('xpdrCode', u.typed); u.typed = ''; } }
  }
}
// What a radio panel's screen shows, 0 … 1 across and down: [text, x, y, size (of the height), colour, 'l' 'c' 'r'],
// ['#', x0, y0, x1, y1, colour] a filled box, ['_', x0, y0, x1, y1, colour] a frame. (src/plates.rs has the same.)
const RCOL = ['#e9edf1', '#30d158', '#8d96a0', '#3ccfff', '#f2b35a', '#0a0d10', '#8bc53f'];
export function rmpPage(i) {
  const R = radio(), u = A.rmp[i], o = [];
  if (!R) return o;
  const rule = (y) => o.push(['#', 0.02, y, 0.98, y + 0.008, 2]);
  if (u.page === 'VHF') {
    const sel = rmpSel(i);
    [1, 2, 3].forEach((n, r) => {
      const v = R.vhf[`VHF${n}`], y = 0.17 + r * 0.29, on = sel === `VHF${n}`, act = v.act.toFixed(3);
      if (n === 3 && act === '131.725') o.push(['DATA', 0.17, y, 0.14, 0, 'c']); else o.push([act, 0.02, y, 0.14, 0, 'l']);
      if (on) { o.push(['#', 0.415, y - 0.065, 0.585, y + 0.065, 6]); o.push(['<', 0.375, y, 0.12, 0, 'c']); }
      o.push([`VHF${n}`, 0.5, y, 0.1, on ? 5 : 0, 'c']);
      if (on) { o.push(['_', 0.65, y - 0.135, 0.985, y + 0.115, 3]); o.push(['STBY', 0.82, y - 0.075, 0.075, 0, 'c']); }
      o.push([on && u.typed ? u.typed.padEnd(7, '-') : v.stby.toFixed(3), 0.82, y + (on ? 0.045 : 0), 0.105, on ? 3 : 0, 'c']);
      if (r < 2) rule(0.32 + r * 0.29);
    });
  } else if (u.page === 'SQWK') {
    o.push([R.xpdr.mode === 'STBY' ? 'STBY' : 'AUTO', 0.5, 0.13, 0.09, R.xpdr.mode === 'STBY' ? 0 : 1, 'c'], ['_', 0.34, 0.24, 0.66, 0.6, 3], ['SQWK', 0.5, 0.32, 0.08, 0, 'c'], [u.typed ? u.typed.padEnd(4, '-') : R.xpdr.code, 0.5, 0.48, 0.15, u.typed ? 3 : 1, 'c'],
      [R.xpdr.mode === 'STBY' ? '*AUTO' : '*STBY', 0.02, 0.17, 0.08, 3, 'l'], ['*IDENT', 0.02, 0.76, 0.08, 3, 'l']);
    if (R.xpdr.ident > 0) o.push(['TRANSMITTING IDENT', 0.98, 0.76, 0.07, 1, 'r']);
  } else if (u.page === 'NAV') o.push(['STBY RAD NAV', 0.5, 0.13, 0.09, u.stby ? 1 : 0, 'c'], ['LS >', 0.97, 0.22, 0.09, 0, 'r'], ['VOR >', 0.97, 0.5, 0.09, 0, 'r'], [u.stby ? '' : 'PRESS STBY', 0.5, 0.75, 0.07, 2, 'c']);
  else o.push([u.page === 'MENU' ? 'MENU' : `${u.page}1  ${u.page}2`, 0.5, 0.13, 0.09, 0, 'c'], [u.page === 'MENU' ? 'VHF DATA MODE' : 'NOT IN USE', 0.5, 0.45, 0.08, 2, 'c']);
  rule(0.89);
  o.push([`SQUAWK : ${R.xpdr.code}`, 0.02, 0.952, 0.07, 0, 'l']);
  return o.filter((q) => q[0]);
}
// A key's `go` carried out; side: the captain's (0) or first officer's.
export function run(go, side, up = true) {
  const at = go.indexOf(':'), kind = go.slice(0, at), k = go.slice(at + 1);
  if (kind[0] === 'r') return rmpKey(Number(kind[1]), k);
  if (kind === 's') { A.sys[k.slice(0, -1)] = Number(k.slice(-1)); return; }
  if (kind === 'x') { const R = radio(); if (R) FG.systems.set('traffic', R.xpdr.traffic === k ? 'ALL' : k); return; }
  if (kind === 'm') {
    if (k === 'SURV') A.mfd[side] = 'SURV'; else if (k === 'MFD') A.mfd[side] = 'FMS';
    else if (k === 'CL') { if (A.checklist) A.checklist(side); } else if (k === 'BIG' && FG.mcdu) FG.mcdu.toggle();
    return;
  }
  A.mfd[side] = 'FMS';
  if (FG.mcdu) FG.mcdu.press(kind, k === '↑↓' ? (up ? '↑' : '↓') : k);
}
const goOn = (go) => { const [a, k] = go.split(':'), R = radio(); return a === 's' ? A.sys[k.slice(0, -1)] === Number(k.slice(-1)) : a === 'x' ? !!R && R.xpdr.traffic === k : a[0] === 'r' && k === 'STBY' ? A.rmp[Number(a[1])].stby : false; };

// a control: what it shows, what a click on it does
function control(it, plate, find) {
  const c = { ...it, x: it.x - plate.x, y: it.y - plate.y, press0: 0, open: 0, openT: 0, ang: null };
  c.id = `${plate.id}.${slug(it.id || it.label || it.k)}`;
  const side = /-2$/.test(plate.id) ? 1 : 0;
  c.u = find(it.use);
  if (it.fine) c.angs = it.opts.map((_, i) => 1.35 - (2.7 * i) / (it.opts.length - 1));
  const can = ['pb', 'rp', 'key', 'sel', 'dim', 'tog', 'fire', 'roll'].includes(it.k) || (it.k === 'win' && !!c.u) || !!it.can;
  const s = can ? slot(c.id) : { n: 0, on: false, at: null }, u = c.u;
  const nOpt = it.opts ? it.opts.length : 0;
  const cur = () => { // (a selector's or toggle's position)
    if (it.park) return FG.pilot.state && FG.pilot.state.parking ? 1 : 0;
    if (u && u.opts) return Math.max(0, u.opts.findIndex((o) => String(o[0]) === String(u.get())));
    return s.at ?? (it.spring || nOpt === 3 || it.opts[1] === 'OFF' ? 1 : 0);
  };
  c.value = () => (it.opts ? cur() : it.k === 'dim' ? c.level() : it.k === 'roll' ? s.at || 0 : null);
  c.level = () => (u && u.get ? u.get() : s.at ?? 0.7);
  c.isOn = () => (it.go ? goOn(it.go) : it.k === 'pb' || it.k === 'rp' || it.k === 'key' ? (u ? !!(u.bot && u.bot() && u.bot().on) : s.on) : false);
  c.lit = () => !!(u && u.lit && u.lit()); // (a FIRE pushbutton's light)
  // the two legends of a pushbutton
  c.legends = () => {
    if (u && (u.top || u.bot)) return [u.top && u.top(), u.bot && u.bot()];
    return [null, { t: it.leg || 'ON', col: it.leg === 'OFF' ? 'white' : 'blue', on: s.on }];
  };
  const works = !!u || !!it.park || !!it.go;
  c.tip = () => { const t = u && (typeof u.tip === 'function' ? u.tip() : u.tip); return `${t || it.label2 || (it.label || 'Pushbutton').replace('\n', ' ')}${it.g ? ' (guarded)' : ''}`; };
  c.click = (o = {}) => {
    c.press0 = 0.13;
    if (it.g != null) c.openT = 2.2;
    const step = (d, n) => Math.max(0, Math.min(n - 1, cur() + d));
    if (it.park) { if (step(o.wheel ? (o.wheel > 0 ? 1 : -1) : cur() ? -1 : 1, 2) !== cur()) FG.pilot.state.parking = !FG.pilot.state.parking; }
    else if (u) {
      if (it.k === 'tog') u.click({ ...o, fy: o.fy ?? -1 });
      else if (it.up) u.click({ ...o, fx: it.up });
      else u.click(o);
    } else if (it.k === 'roll') { const up = o.wheel ? o.wheel > 0 : (o.fy ?? -1) < 0; s.at = (s.at || 0) + (up ? 1 : -1); if (it.go) run(it.go, side, up); }
    else if (it.go) run(it.go, side);
    else if (it.opts) {
      const d = o.wheel ? (o.wheel > 0 ? 1 : -1) * (it.k === 'tog' ? -1 : 1) : it.k === 'tog' ? (o.fy < 0 ? -1 : 1) : o.fx < 0 ? -1 : 1;
      s.at = step(d, nOpt);
      if (it.spring) setTimeout(() => { s.at = 1; }, 350);
    } else if (it.k === 'dim') s.at = Math.round(Math.max(0, Math.min(1, c.level() + (o.wheel ? o.wheel * 0.1 : o.fx < 0 ? -0.2 : 0.2))) * 20) / 20;
    else s.on = !s.on;
    register(c);
  };
  if (can) {
    c.can = true;
    known[c.id] = { id: c.id, label: c.tip(), kind: it.g != null ? 'guarded' : it.k, works, press: c.click };
  }
  c.sig = () => {
    if (it.go) return String(c.isOn());
    if (it.k === 'pb' || it.k === 'rp' || it.k === 'key' || it.k === 'lamp') return JSON.stringify(c.legends());
    if (it.k === 'fire') return u ? u.sig() : '';
    if (it.k === 'win') return it.rmp != null ? JSON.stringify(rmpPage(it.rmp)) : u ? u.sig() : '';
    return '';
  };
  return c;
}
// A plate's bare face: its edges catch the light, and each button stands in its own shadow.
const RAISED = { pb: 1, rp: 1, key: 0.7, fire: 1.5, sel: 1, dim: 1, tog: 0.6, roll: 0.8, win: 0.5, bezel: 0.7 };
function ground(plate, cs, k, W, H) {
  const cv = canvas(W, H), b = cv.getContext('2d');
  b.fillStyle = '#fff'; b.fillRect(0, 0, W, H); // (the strip under the picture stays white: what is only coloured)
  b.setTransform(k, 0, 0, k, 0, 0); b.fillStyle = FACE[plate.surf]; b.fillRect(0, 0, plate.w, plate.h);
  if (plate.bare || k < 1) return cv;
  b.save(); b.beginPath(); b.rect(0, 0, plate.w, plate.h); b.clip();
  for (const c of cs) {
    const h = RAISED[c.k]; if (!h) continue;
    const round = ['sel', 'dim', 'tog'].includes(c.k), w = round ? Math.min(c.w, c.h) : c.w, t = round ? w : c.h;
    b.shadowColor = 'rgba(0,0,0,.62)'; b.shadowBlur = 4.2 * h * k; b.shadowOffsetY = 1.3 * h * k; b.fillStyle = '#20242a';
    b.beginPath(); if (round) b.arc(c.x, c.y, w * (c.k === 'tog' ? 0.28 : 0.42), 0, 7); else b.roundRect(c.x - w / 2 + 0.4, c.y - t / 2 + 0.4, w - 0.8, t - 0.8, 1.5); b.fill();
  }
  b.restore();
  for (const [x0, y0, x1, y1, col] of [[0, 0.35, plate.w, 0.35, 'rgba(255,255,255,.22)'], [0.35, 0, 0.35, plate.h, 'rgba(255,255,255,.12)'], [0, plate.h - 0.4, plate.w, plate.h - 0.4, 'rgba(0,0,0,.38)'], [plate.w - 0.4, 0, plate.w - 0.4, plate.h, 'rgba(0,0,0,.28)']]) { b.strokeStyle = col; b.lineWidth = 0.8; b.beginPath(); b.moveTo(x0, y0); b.lineTo(x1, y1); b.stroke(); }
  return cv;
}
function paint(plate, cs, b, g, k, W, H, face) {
  const mm = (c) => { c.setTransform(k, 0, 0, k, 0, 0); };
  b.setTransform(1, 0, 0, 1, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  b.drawImage(face, 0, 0);
  mm(b); mm(g);
  if (plate.decal) { b.fillStyle = '#101215'; b.fillRect(0, plate.h, plate.w, plate.extra); }
  const say = (x, y, t, size, col = '#eef2f6', weight = 600, only = null) => {
    if (!t) return;
    for (const c of only ? [only] : [b, g]) { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = c === b ? col : col === '#eef2f6' ? '#b9c4cf' : col; c.fillText(t, x, y); }
  };
  // the fasteners, a quarter turn each
  const nx = plate.w > 250 ? 3 : 2, ny = plate.h > 150 ? 3 : 2;
  if (plate.decal) for (const q of [b, g]) { q.font = `700 6px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = q === b ? '#eef2f6' : '#b9c4cf'; q.fillText(plate.decal, 30, plate.h + 6); }
  if (!plate.bare && plate.h > 40 && plate.w > 60) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (i > 0 && i < nx - 1) continue;
    const x = 4 + (plate.w - 8) * i / (nx - 1), y = 5 + (plate.h - 10) * j / (ny - 1);
    b.fillStyle = '#23272c'; b.beginPath(); b.arc(x, y, plate.latch ? 5 : 2.3, 0, 7); b.fill();
    b.strokeStyle = '#8b939c'; b.lineWidth = 0.6; b.beginPath(); b.moveTo(x - 1.3, y - 1.1); b.lineTo(x + 1.3, y + 1.1); b.stroke();
  }
  const test = annTest(), dimmed = annDim();
  const legend = (x, y, w, h, [top, bot]) => {
    const two = top && top.t && bot && bot.t;
    for (const [L, dy] of [[top, two ? -0.21 : 0], [bot, two ? 0.21 : 0]]) {
      if (!L || !L.t) continue;
      const on = L.on || test, f = Math.min(h * (two ? 0.27 : 0.34), (w * 1.45) / Math.max(3, L.t.length));
      for (const c of [b, g]) { c.globalAlpha = on && dimmed ? 0.6 : 1; c.font = `700 ${f}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = on ? LIT[L.col] || LIT.white : c === b ? '#3b4149' : '#000'; c.fillText(L.t, x, y + h * dy); c.globalAlpha = 1; }
    }
  };
  for (const c of cs) {
    const { x, y, w, h } = c, ox = plate.x, oy = plate.y;
    switch (c.k) {
      case 'line': case 'flow':
        b.strokeStyle = c.col; b.lineWidth = c.lw; b.lineJoin = 'round'; b.beginPath(); c.pts.forEach(([a, d], i) => (i ? b.lineTo(a - ox, d - oy) : b.moveTo(a - ox, d - oy))); b.stroke();
        break;
      case 'frame': b.strokeStyle = '#dfe5ea'; b.lineWidth = 0.7; b.beginPath(); b.roundRect(x, y, w, h, 4); b.stroke(); break;
      case 'text': say(x, y, c.t, c.size, c.col); break;
      case 'vtext': [...c.t].forEach((l, i) => say(x, y + (i - (c.t.length - 1) / 2) * (c.size ? c.size * 1.35 : 5.6), l, c.size || 4.6)); break;
      case 'plabel': say(x, y, c.t, 2.8); break;
      case 'solid': break;
      case 'bezel': b.fillStyle = '#7d8791'; b.beginPath(); b.roundRect(x - w / 2, y - h / 2, w, h, 3); b.fill(); b.strokeStyle = '#4b545d'; b.lineWidth = 0.8; b.stroke(); break;
      case 'arc': b.strokeStyle = '#e9edf1'; b.lineWidth = 0.7; b.beginPath(); b.arc(x, y, c.r, c.a0, c.a1); b.stroke(); break;
      case 'haz': { // (the yellow and black frame round the gravity extension's handle)
        b.save(); b.beginPath(); b.rect(x - w / 2, y - h / 2, w, h); b.clip(); b.fillStyle = '#d9a514'; b.fillRect(x - w / 2, y - h / 2, w, h); b.strokeStyle = '#17191c'; b.lineWidth = 4.6;
        for (let q = -h; q < w + h; q += 11) { b.beginPath(); b.moveTo(x - w / 2 + q, y + h / 2); b.lineTo(x - w / 2 + q + h, y - h / 2); b.stroke(); } b.restore();
        b.fillStyle = '#1a1d21'; b.beginPath(); b.roundRect(x - w / 2 + 11, y - h / 2 + 10, w - 22, h - 20, 5); b.fill(); break;
      }
      case 'gauge': { // (the brakes' pressure: accumulator above, the two sides below)
        b.fillStyle = '#7d8791'; b.beginPath(); b.arc(x, y, c.r + 1.2, 0, 7); b.fill(); b.fillStyle = '#08090b'; b.beginPath(); b.arc(x, y, c.r, 0, 7); b.fill();
        say(x, y - 13, 'YELLOW', 2.9); say(x, y + 13.5, 'GREEN', 2.9); say(x - 16.5, y, 'ACCU', 2.3); say(x + 16.5, y - 1.5, 'PSI', 2.1); say(x + 16.5, y + 1.4, 'x1000', 2.1);
        for (const q of [b, g]) { q.lineWidth = 0.9; for (const [px, a0, a1] of [[-3, 2.4, 3.9], [3, -0.75, 0.75]]) { q.strokeStyle = '#30d158'; q.beginPath(); q.arc(x + px, y, 7.5, a0, a1); q.stroke(); } q.strokeStyle = '#f2b35a'; q.lineWidth = 0.8; for (const [dx, dy] of [[-8, -4.5], [8, -4.5], [8, 4.5]]) { q.beginPath(); q.moveTo(x + dx * 0.25, y + dy * 0.4); q.lineTo(x + dx * 0.95, y + dy * 1.1); q.stroke(); } }
        break;
      }
      case 'roll': b.fillStyle = '#0b0c0e'; b.beginPath(); b.roundRect(x - w / 2 - 2, y - h / 2 - 1, w + 4, h + 2, 2.5); b.fill(); if (c.ring || c.wide) { b.strokeStyle = '#cfd6dd'; b.lineWidth = 0.7; b.beginPath(); b.roundRect(x - w / 2 - 4, y - h / 2 - 3, w + 8, h + 6, 4); b.stroke(); } break;
      case 'bar': b.fillStyle = c.col; b.beginPath(); b.roundRect(x - 17, y - 3.6, 34, 7.2, 1); b.fill(); say(x, y + 0.2, c.t, 4.4, '#101316', 800, b); b.strokeStyle = c.col; b.lineWidth = 1.4; b.beginPath(); b.moveTo(x, y + 3); b.lineTo(x, y + 9); b.stroke(); break;
      case 'slot': b.fillStyle = '#0c0d0f'; b.beginPath(); b.roundRect(x - w / 2, y - h / 2, w, h, w / 2); b.fill(); break;
      case 'disc': b.fillStyle = '#2b3036'; b.beginPath(); b.arc(x, y, c.r, 0, 7); b.fill(); b.fillStyle = '#15171a'; for (let i = -4; i <= 4; i++) { const l = Math.sqrt(Math.max(0, (c.r - 3) ** 2 - (i * 3.6) ** 2)); b.fillRect(x - l, y + i * 3.6 - 0.8, 2 * l, 1.6); } break;
      case 'placard': b.strokeStyle = '#cfd6dd'; b.lineWidth = 0.5; b.strokeRect(x - w / 2, y - h / 2, w, h); say(x, y - 22, 'SPEED LIMITS', 4); [['VFE 1', '255'], ['VFE 2', '212'], ['VFE 3', '195'], ['FULL', '186'], ['VLE', '250']].forEach(([a, v], i) => { say(x - 13, y - 12 + i * 8, a, 3.6); say(x + 15, y - 12 + i * 8, v, 3.6); }); break;
      case 'light': b.fillStyle = '#d8d3c4'; b.fillRect(x - w / 2, y - h / 2, w, h); b.strokeStyle = '#2b3036'; b.lineWidth = 1.5; b.strokeRect(x - w / 2, y - h / 2, w, h); g.fillStyle = '#5a564a'; g.fillRect(x - w / 2, y - h / 2, w, h); break;
      case 'jack': b.fillStyle = '#9aa1a8'; b.fillRect(x - w / 2, y - h / 2, w, h); b.fillStyle = '#1a1c1f'; b.beginPath(); b.arc(x, y, 9, 0, 7); b.fill(); b.strokeStyle = '#6d747c'; b.lineWidth = 1.4; b.stroke(); say(x, y + h / 2 + 5, 'HEADSET', 3); break;
      case 'lamp': b.fillStyle = '#0d0e10'; b.fillRect(x - w / 2, y - h / 2, w, h); legend(x, y, w, h, c.legends()); break;
      case 'win': {
        b.fillStyle = '#05070a'; b.fillRect(x - w / 2, y - h / 2, w, h); b.strokeStyle = '#23272c'; b.lineWidth = 1.6; b.strokeRect(x - w / 2, y - h / 2, w, h);
        const digits = (px, py, t, size, col, al = 'center') => { for (const q of [b, g]) { q.font = `600 ${size}px ui-monospace, monospace`; q.textAlign = al; q.textBaseline = 'middle'; q.fillStyle = col; q.fillText(t, px, py); } };
        if (c.rmp != null) for (const q of rmpPage(c.rmp)) {
          const X = (v) => x + (v - 0.5) * w, Y = (v) => y + (v - 0.5) * h;
          if (q[0] === '#') { for (const z of [b, g]) { z.fillStyle = RCOL[q[5]]; z.fillRect(X(q[1]), Y(q[2]), X(q[3]) - X(q[1]), Y(q[4]) - Y(q[2])); } }
          else if (q[0] === '_') { for (const z of [b, g]) { z.strokeStyle = RCOL[q[5]]; z.lineWidth = 0.5; z.strokeRect(X(q[1]), Y(q[2]), X(q[3]) - X(q[1]), Y(q[4]) - Y(q[2])); } }
          else digits(X(q[1]), Y(q[2]), q[0], q[3] * h, RCOL[q[4]], { l: 'left', c: 'center', r: 'right' }[q[5]]);
        }
        else if (c.u) { const S = FG.systems && FG.systems.ready && FG.systems.ready() ? FG.systems.S : null; digits(x, y + 0.4, S && S.radio ? S.radio.xpdr.code : '----', h * 0.8, '#f2b35a'); }
        break;
      }
      case 'pb': case 'rp': case 'key': {
        const small = c.k === 'key', round = c.k === 'rp' || !!c.round;
        if (c.haz) break;
        if (!small && !round) { b.strokeStyle = '#dfe5ea'; b.lineWidth = 0.6; b.strokeRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6); }
        if (c.ring) { b.strokeStyle = '#dfe5ea'; b.lineWidth = 0.6; b.beginPath(); b.roundRect(x - w / 2 - 1.8, y - h / 2 - 1.8, w + 3.6, h + 3.6, 2); b.stroke(); }
        b.fillStyle = c.col ? hex(c.col) : '#101215'; if (round) { b.beginPath(); b.arc(x, y, w / 2 + 0.4, 0, 7); b.fill(); } else b.fillRect(x - w / 2 - 0.3, y - h / 2 - 0.3, w + 0.6, h + 0.6);
        if (small) {
          const lit = c.isOn() && !!(c.u || c.go || c.call || c.green), rows = String(c.text).split('\n'), n = rows.length, bars = c.call || c.green;
          const f = Math.min(h * (n > 1 ? 0.36 : bars ? 0.36 : 0.52), (w * 1.18) / Math.max(1.9, ...rows.map((r) => r.length)));
          rows.forEach((r, i) => say(x, y + 0.2 + (bars ? h * 0.2 : 0) + (i - (n - 1) / 2) * f * 1.08, r, f, c.tc || (c.call ? (lit ? '#c9d2da' : '#4a525b') : lit && !bars ? '#4be07a' : '#eef2f6')));
          if (bars && lit) for (const q of [b, g]) { q.fillStyle = '#35e060'; if (c.call) for (let i = 0; i < 3; i++) q.fillRect(x - w * 0.24, y - h * 0.36 + i * h * 0.11, w * 0.48, h * 0.06); else q.fillRect(x - w * 0.25, y - h * 0.34, w * 0.5, h * 0.2); }
        } else if (!round) legend(x, y, w * 0.94, h * 0.94, c.legends());
        else if (c.isOn()) { for (const q of [b, g]) { q.fillStyle = '#6fc8ff'; q.beginPath(); q.arc(x, y, w * 0.2, 0, 7); q.fill(); } }
        if (!small) say(x, y - h / 2 - (round ? 4.2 : c.g != null ? 6.6 : 5.6), c.label, Math.min(3.1, 34 / Math.max(6, c.label.length) + 0.4));
        break;
      }
      case 'fire': {
        const on = c.lit() || test;
        b.strokeStyle = '#b3271c'; b.lineWidth = 2.4; b.strokeRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6);
        b.fillStyle = on ? '#d0261a' : '#4a1410'; b.fillRect(x - w / 2, y - h / 2, w, h); if (on) { g.fillStyle = '#ff3b30'; g.fillRect(x - w / 2, y - h / 2, w, h); }
        say(x, y - 7, c.name, 7.5, on ? '#fff3e8' : '#dba9a1', 800); say(x, y + 3, 'FIRE', 7.5, on ? '#fff3e8' : '#dba9a1', 800); say(x, y + 12, 'PUSH', 3.6);
        break;
      }
      case 'sel': case 'dim': case 'tog': {
        const r = w / 2;
        if (c.num) { b.fillStyle = '#d5dade'; b.fillRect(x - 11, y - 9.5, 22, 19); b.fillStyle = '#121417'; b.fillRect(x - 7.5, y - 6.5, 15, 13); say(x, y + 0.4, c.num, 9); break; }
        if (c.fine) { ['1', '2', 'LS', '1', '2', 'MKR'].forEach((l, i) => { const a = -c.angs[i]; say(x + Math.sin(a) * (r + 2.6 + (l.length - 1) * 0.9), y - Math.cos(a) * (r + 2.4), l, 2.3); }); say(x - 10.5, y - 8, 'ADF', 2.4); say(x + 10.5, y - 8, 'VOR', 2.4); break; }
        if (c.bare) break;
        if (c.k === 'sel') c.opts.forEach((l, i) => { const a = selAng(i, c.opts.length); say(x + Math.sin(a) * (r + 4.4 + 0.75 * l.length), y - Math.cos(a) * (r + 3.4), l, 2.7); b.strokeStyle = '#dfe5ea'; b.lineWidth = 0.6; b.beginPath(); b.moveTo(x + Math.sin(a) * (r + 0.6), y - Math.cos(a) * (r + 0.6)); b.lineTo(x + Math.sin(a) * (r + 1.8), y - Math.cos(a) * (r + 1.8)); b.stroke(); });
        else if (c.k === 'dim' && !c.black) { b.strokeStyle = '#dfe5ea'; b.lineWidth = 0.6; b.beginPath(); b.arc(x, y, r + 1.8, Math.PI * 0.8, Math.PI * 2.2); b.stroke(); }
        else if (c.k === 'tog') c.opts.forEach((l, i) => say(x + (c.big ? 0 : 0), y - h / 2 - 1.2 + (i / Math.max(1, c.opts.length - 1)) * (h + 2.4), i === 0 || i === c.opts.length - 1 ? l : '', 2.6));
        say(x, c.k === 'tog' ? y - h / 2 - 5.2 : c.k === 'sel' ? y - r - 7.4 : plate.surf.startsWith('gs') || plate.surf === 'ovh' || c.above ? y - r - 4.4 : y + r + (c.black ? 2.6 : 3.6), c.label, c.black ? 2.3 : Math.min(3.1, 34 / Math.max(6, c.label.length) + 0.4));
        break;
      }
    }
  }
}
const selAng = (i, n) => (n > 1 ? -0.95 + (1.9 * i) / (n - 1) : 0);

// the plate's shape: one mesh, its moving parts turned by hand (only while something moves)
function shape(plate, cs, W, H, k) {
  const pos = [], nor = [], uv = [], col = [], own = [], idx = [], parts = [];
  const px = (x) => (x - plate.w / 2) / 1000, py = (y) => (plate.h / 2 - y) / 1000;
  const white = new THREE.Color(1, 1, 1), sw = [0.5, 4 / H];
  let who = -1;
  const quad = (p, uvs, color) => {
    const a = new THREE.Vector3(...p[0]), n = new THREE.Vector3(...p[1]).sub(a).cross(new THREE.Vector3(...p[2]).sub(a)).normalize(), i0 = pos.length / 3;
    p.forEach((q, i) => { pos.push(...q); nor.push(n.x, n.y, n.z); uv.push(...(uvs ? uvs[i] : sw)); col.push(color.r, color.g, color.b); own.push(who); });
    idx.push(i0, i0 + 1, i0 + 2); if (p.length === 4) idx.push(i0, i0 + 2, i0 + 3);
  };
  const C = (n) => new THREE.Color(n);
  // a block with sloping sides: w × h at z0, less `s` all round at z1; its top shows the picture there (pic) or a colour
  const block = (cx, cy, w, h, z0, z1, s, color, pic) => {
    const c0 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => [cx + a * w / 2, cy + d * h / 2, z0]), c1 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => [cx + a * (w / 2 - s), cy + d * (h / 2 - s), z1]);
    for (let i = 0; i < 4; i++) quad([c0[i], c0[(i + 1) % 4], c1[(i + 1) % 4], c1[i]], null, color);
    quad(c1, pic ? c1.map(([x, y]) => pict(x, y)) : null, pic ? white : color);
  };
  const pict = (x, y) => [(x * 1000 + plate.w / 2) * k / W, 1 - ((plate.h / 2 - y * 1000) * k) / H];
  const drum = (cx, cy, r0, r1, z0, z1, n, color, pic) => {
    const at = (i, r, z) => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]; };
    for (let i = 0; i < n; i++) { quad([at(i, r0, z0), at(i + 1, r0, z0), at(i + 1, r1, z1), at(i, r1, z1)], null, color);
      const t = [[cx, cy, z1], at(i, r1, z1), at(i + 1, r1, z1)]; quad(t, pic ? t.map(([x, y]) => pict(x, y)) : null, pic ? white : color); }
  };
  // a smooth skin: nu × nv steps of f(u, v) (0 … 1 each); its outside where u × v points; normals from nrm or the skin
  const skin = (nu, nv, f, color, nrm) => {
    const i0 = pos.length / 3, e = 1e-3, P3 = (u, v) => new THREE.Vector3(...f(u, v));
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, q = f(u, v);
      const n = nrm ? new THREE.Vector3(...nrm(u, v)).normalize() : P3(Math.min(1, u + e), v).sub(P3(Math.max(0, u - e), v)).cross(P3(u, Math.min(1, v + e)).sub(P3(u, Math.max(0, v - e)))).normalize();
      pos.push(...q); nor.push(n.x || 0, n.y || 0, n.lengthSq() > 0.5 ? n.z : 1); uv.push(...sw); col.push(color.r, color.g, color.b); own.push(who);
      if (i < nu && j < nv) { const a = i0 + i * (nv + 1) + j, d = a + nv + 1; idx.push(a, d, d + 1, a, d + 1, a + 1); }
    }
  };
  // a rounded lump: half sizes a b c (m); k 1: an ellipsoid, towards 0: a box
  const pw = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  const lump = (cx, cy, cz, a, b, c, k, color, nu = 20, nv = 10) => skin(nu, nv, (u, v) => { const A = u * 2 * Math.PI, V = (v - 0.5) * Math.PI, r = pw(Math.cos(V), k); return [cx + a * r * pw(Math.cos(A), k), cy + b * r * pw(Math.sin(A), k), cz + c * pw(Math.sin(V), k)]; }, color,
    (u, v) => { const A = u * 2 * Math.PI, V = (v - 0.5) * Math.PI, r = Math.max(1e-3, Math.cos(V)) ** (2 - k); return [r * pw(Math.cos(A), 2 - k) / a, r * pw(Math.sin(A), 2 - k) / b, pw(Math.sin(V), 2 - k) / c]; });
  // a corner list (m) as one flat face, a side wall along it, a shape pushed out across (profile y, z between two x)
  const poly = (pts, color) => { for (let i = 1; i < pts.length - 1; i++) quad([pts[0], pts[i], pts[i + 1]], null, color); };
  const across = (prof, x0, x1, color) => { // (prof: anticlockwise seen from +x, y to the right)
    const at = (x) => prof.map(([y, z]) => [x, y, z]);
    poly(at(x1), color); poly(at(x0).reverse(), color);
    prof.forEach((q, i) => { const n = prof[(i + 1) % prof.length]; quad([[x1, ...q], [x0, ...q], [x0, ...n], [x1, ...n]], null, color); });
  };
  // a round segment standing on the plate: from y0 to y1, `up` high (a quadrant beside a lever)
  const arch = (y0, y1, z0, up, n = 22) => { const q = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; q.push([(y0 + y1) / 2 + Math.cos(a) * (y1 - y0) / 2, z0 + Math.sin(a) ** 0.8 * up]); } return q; };
  // a body standing round a panel: its outline (mm from the plate's corner, going round clockwise), the gap's dark face,
  // a raised rim, and its sides down to the floor
  const body = (out, dn, deep, rim, color) => {
    const P2 = out.map(([x, y]) => [px(x), py(y)]), n = P2.length, z = -0.0012;
    const off = P2.map((q, i) => { const a = P2[Math.max(0, i - 1)], b = P2[Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t); return [q[0] - t[1] / l * rim * -1, q[1] + t[0] / l * rim * -1]; });
    poly([...P2].reverse().map(([x, y]) => [x, y, z]), C(0x1b1e22));
    const hi = 0.008;
    for (let i = 0; i < n - 1; i++) {
      const a = P2[i], b = P2[i + 1], c = off[i + 1], d = off[i];
      const both = (q) => { const u = new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])), v = new THREE.Vector3(...q[2]).sub(new THREE.Vector3(...q[0])); return u.cross(v); };
      const face = (q, dir) => quad(both(q).dot(new THREE.Vector3(...dir)) >= 0 ? q : [...q].reverse(), null, color);
      const o = [d[0] - a[0], d[1] - a[1], 0];
      face([[...a, z], [...b, z], [...b, hi], [...a, hi]], o.map((v) => -v));
      face([[...a, hi], [...b, hi], [...c, hi], [...d, hi]], [0, 0, 1]);
      face([[...d, hi], [...c, hi], [c[0] + dn[0] * deep, c[1] + dn[1] * deep, hi + dn[2] * deep], [d[0] + dn[0] * deep, d[1] + dn[1] * deep, hi + dn[2] * deep]], o);
    }
  };
  const corner = (cx, cy, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const decal = (p, x, y, w, h) => quad(p, [[x, y + h], [x + w, y + h], [x + w, y], [x, y]].map(([u, v]) => [u * k / W, 1 - v * k / H]), white); // (a piece of the picture, mm)
  const part = (c, name, pivot, make) => { const a = pos.length / 3; make(); parts.push({ c, name, a, b: pos.length / 3, pivot, at: NaN }); };

  const face = C(FACE[plate.surf]), edge = face.clone().multiplyScalar(0.62);
  // the plate: a chamfer round it so that its edge catches the light
  if (!plate.bare) block(0, 0, plate.w / 1000, plate.h / 1000, 0, T_ - 0.0008, 0, edge); if (!plate.bare) block(0, 0, plate.w / 1000, plate.h / 1000, T_ - 0.0008, T_, 0.0008, face.clone().multiplyScalar(1.25), true);
  const beige = C(0xd9d2bd), dark = C(0x1a1c1f), knob = C(0x2a2d31), steel = C(0xb9c0c8);
  cs.forEach((c, i) => {
    who = c.can ? i : -1;
    const x = px(c.x), y = py(c.y), w = (c.w || 0) / 1000, h = (c.h || 0) / 1000, r = w / 2;
    if (c.k === 'solid') { solidShape(c, x, y, w, h); return; }
    if (c.haz) { // (the gravity extension: its handle under a cover hinged on the left)
      block(x, y, 0.050, 0.034, T_, T_ + 0.0006, 0, C(0x14171a));
      part(c, 'cap', null, () => { block(x, y, w, 0.0085, T_, T_ + 0.0065, 0.0012, C(0xdfe4e8)); for (const q of [-1, 1]) block(x + q * 0.0215, y, 0.007, 0.017, T_, T_ + 0.0075, 0.001, C(0xb8402e)); });
      const hx = x - 0.0415;
      part(c, 'gate', [hx, T_ + 0.004], () => { for (const [dx, dy, a, b] of [[0, 0.024, 0.08, 0.010], [0, -0.024, 0.08, 0.010], [-0.0345, 0, 0.011, 0.038], [0.0345, 0, 0.011, 0.038]]) block(x + dx, y + dy, a, b, T_ + 0.006, T_ + 0.0115, 0.0006, C(0x6d5510), true); });
      block(hx, y, 0.005, 0.058, T_, T_ + 0.008, 0.001, C(0x15171a));
      return;
    }
    if (c.k === 'roll') { // (a wheel across the plate, a bit of it over the face)
      const R = c.wide ? 0.0145 : 0.0125, zc = T_ + (c.wide ? 0.0085 : 0.0075) - R, n = 24, half = w / 2;
      if (c.wide) for (const q of [-1, 1]) across(arch(y - 0.016, y + 0.016, T_, 0.010, 12), x + q * (half + 0.0022) - 0.0018, x + q * (half + 0.0022) + 0.0018, C(0x59626c));
      part(c, 'roll', [y, zc], () => {
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, r = i % 2 ? R : R - 0.0007, q = (a, X) => [X, y + Math.cos(a) * r, zc + Math.sin(a) * r];
          quad([q(a0, x - half), q(a1, x - half), q(a1, x + half), q(a0, x + half)], null, C(i % 2 ? 0x34383d : 0x1b1d20));
          for (const e of [-1, 1]) { const t = [[x + e * half, y, zc], q(a0, x + e * half), q(a1, x + e * half)]; quad(e > 0 ? t : t.reverse(), null, C(0x24272b)); }
        }
      });
      return;
    }
    if (c.k === 'pb' || c.k === 'fire') {
      block(x, y, w + 0.004, h + 0.004, T_, T_ + 0.0012, 0.0004, C(0x24272b));
      part(c, 'cap', null, () => block(x, y, w, h, T_ - 0.002, T_ + (c.k === 'fire' ? 0.008 : 0.0046), 0.0007, c.k === 'fire' ? C(0x5d1a14) : dark, true));
      if (c.g != null) {
        const G = C(c.g), hx = y + h / 2 + 0.0035, gw = w + 0.0055, z = T_ + 0.0095;
        part(c, 'guard', [hx, T_ + 0.004], () => {
          block(x, y + 0.0008, gw, h + 0.0055, z - 0.0018, z, 0.0008, G);
          for (const s of [-1, 1]) block(x + s * (gw / 2 - 0.0007), y + 0.0008, 0.0014, h + 0.0055, T_ + 0.0014, z - 0.0016, 0, G);
          block(x, y - h / 2 - 0.0012, gw, 0.0016, T_ + 0.0014, z - 0.0016, 0, G); block(x, y - h / 2 - 0.004, gw * 0.5, 0.0045, T_ + 0.004, T_ + 0.0062, 0.0006, G);
        });
        block(x, hx + 0.0004, gw, 0.0022, T_, T_ + 0.0052, 0.0003, G.clone().multiplyScalar(0.7));
      }
    } else if (c.tbar) { // (the parking brake: a T-handle over its hub, the pointer beside it; drawn at ON)
      drum(x, y, 0.0125, 0.0115, T_, T_ + 0.003, 24, C(0x33383e));
      part(c, 'turn', [x, y], () => {
        drum(x, y, 0.0095, 0.0075, T_ + 0.002, T_ + 0.026, 16, dark);
        across([[y - 0.0045, T_ + 0.004], [y + 0.0045, T_ + 0.004], [y + 0.0045, T_ + 0.012], [y - 0.0045, T_ + 0.012]], x + 0.004, x + 0.0225, C(0x24272b));
        lump(x, y, T_ + 0.031, 0.0088, 0.0385, 0.0082, 0.42, C(0x1b1d20), 28, 12);
        const z = T_ + 0.0394; decal([[x - 0.0042, y + 0.027, z], [x - 0.0042, y - 0.027, z], [x + 0.0042, y - 0.027, z], [x + 0.0042, y + 0.027, z]], 3, plate.h + 1.8, 54, 8.4);
      });
    } else if (c.k === 'win' && c.can) block(x, y, w, h, T_, T_ + 0.0002, 0, dark, true); // (a window to click on)
    else if (c.k === 'key' && c.round) part(c, 'cap', null, () => drum(x, y, r, r - 0.0005, T_ - 0.002, T_ + 0.0028, 18, dark, true));
    else if (c.k === 'key') part(c, 'cap', null, () => block(x, y, w, h, T_ - 0.002, T_ + 0.0026, 0.0006, c.col ? C(c.col) : dark, true));
    else if (c.k === 'rp') { drum(x, y, r + 0.0018, r + 0.0014, T_, T_ + 0.0016, 18, C(0x8d949c)); part(c, 'cap', null, () => drum(x, y, r, r - 0.0004, T_ - 0.002, T_ + 0.0048, 18, c.col ? C(c.col) : dark, true)); }
    else if (c.k === 'sel' || c.k === 'dim') {
      const K = c.black ? knob : beige, tall = c.black ? 0.011 : c.big ? 0.014 : c.two ? 0.010 : 0.0125, R = c.small && !c.black ? r * 0.82 : r;
      drum(x, y, R + 0.0012, R + 0.0006, T_, T_ + 0.0014, 20, C(0x33383e));
      part(c, 'turn', [x, y], () => {
        drum(x, y, R * 0.92, R * 0.84, T_ + 0.0012, T_ + tall * (c.k === 'sel' ? 0.55 : 1), 20, K);
        if (c.k === 'sel') { block(x, y, R * 0.62, R * 1.95, T_ + tall * 0.5, T_ + tall, 0.0008, K); block(x, y + R * 0.52, 0.0012, R * 0.8, T_ + tall, T_ + tall + 0.0003, 0, dark); }
        else if (c.two) { drum(x, y, R * 0.6, R * 0.55, T_ + tall, T_ + tall + 0.010, 18, K); block(x, y + R * 0.3, 0.0012, R * 0.45, T_ + tall + 0.010, T_ + tall + 0.0103, 0, dark); }
        else block(x, y + R * 0.45, 0.0012, R * 0.7, T_ + tall, T_ + tall + 0.0003, 0, c.black ? white : dark);
      });
    } else if (c.k === 'tog') {
      const q = c.big ? 1.7 : 1;
      if (c.big) { // (an engine master: a square knob with the engine's number on a rubber boot)
        block(x, y, w, h, T_, T_ + 0.0012, 0.0004, C(0xaeb6bd)); block(x, y, w - 0.003, h - 0.003, T_, T_ + 0.0016, 0.0004, C(0x15171a));
        part(c, 'tip', [y, T_ + 0.002], () => {
          for (let i = 0; i < 4; i++) drum(x, y, 0.0098 - i * 0.0014, 0.0088 - i * 0.0014, T_ + 0.001 + i * 0.0034, T_ + 0.0048 + i * 0.0034, 16, C(i % 2 ? 0x22262a : 0x2d3136));
          drum(x, y, 0.0032, 0.0032, T_ + 0.013, T_ + 0.024, 10, steel); block(x, y, 0.022, 0.019, T_ + 0.022, T_ + 0.031, 0.0006, C(0xcfd5da), true);
        });
        return;
      }
      drum(x, y, 0.0048 * q, 0.0044 * q, T_, T_ + 0.0026, 12, steel);
      part(c, 'tip', [y, T_ + 0.002], () => drum(x, y, 0.0015 * q, 0.0024 * q, T_ + 0.002, T_ + 0.0145 * q, 10, steel));
    }
  });
  // the bigger things: the hand rests, the levers with their quadrants, the handset, the pedestal itself
  function solidShape(c, x, y, w, h) {
    const mm = (v) => v / 1000, grey = C(0x5b646e), black = C(0x16181b);
    const lever = (deep, make) => part(c, 'lever', [y, -deep], make);
    switch (c.what) {
      case 'fore': body([[0, -13], ...corner(490, 372, 30, 0, Math.PI / 2).map(([a, b]) => [520 - a, b]), ...corner(490, 372, 30, Math.PI / 2, 0), [520, -13]], [0, -0.2148, -0.9766], 0.62, 0.007, C(0x5a636e)); break;
      case 'aft': {
        body([[0, -10], ...corner(400, 380, 60, Math.PI / 2, 0).map(([a, b]) => [460 - a, b]).reverse(), ...corner(400, 380, 60, Math.PI / 2, 0), [460, -10]], [0, -0.0767, -0.9971], 0.52, 0.007, C(0x5a636e));
        // (behind the plates: the end, with the handset's bed in it)
        poly([[460, 362], [0, 362], ...corner(400, 380, 60, Math.PI / 2, 0).map(([a, b]) => [460 - a, b]).reverse(), ...corner(400, 380, 60, Math.PI / 2, 0)].reverse().map(([a, b]) => [px(a), py(b), T_]).reverse(), face);
        block(px(178), py(393), 0.330, 0.050, T_, T_ + 0.0003, 0, C(0x2b3036));
        for (const [a, b, q, r] of [[178, 367, 330, 2], [178, 419, 330, 2], [12.5, 393, 2, 54], [344, 393, 2, 54]]) block(px(a), py(b), mm(q), mm(r), T_, T_ + 0.004, 0.0004, C(0x4a525b));
        break;
      }
      case 'rest': { // (a padded hump, higher before the ball, its sides steep)
        const H_ = (v) => 0.033 + 0.008 * Math.sin((v + 1) * 1.45) - (v > 0.45 ? (v - 0.45) * 0.014 : 0);
        skin(14, 48, (a, b) => { const r = Math.sin(a * Math.PI / 2), A = b * 2 * Math.PI, u = r * pw(Math.cos(A), 0.55), v = r * pw(Math.sin(A), 0.55); return [x + w / 2 * u * (1 - 0.06 * v), y + h / 2 * v, T_ + H_(v) * (1 - r ** 6) ** 0.45]; }, C(0x5c6269));
        break;
      }
      case 'ball': // (its bed in the hump's front, the ball standing out of it)
        drum(x, y, 0.0205, 0.0185, T_ + 0.024, T_ + 0.0405, 28, C(0x24272b));
        part(c, 'cap', null, () => lump(x, y, T_ + 0.0375, 0.0135, 0.0135, 0.0115, 1, C(0x3a4048), 20, 12));
        break;
      case 'quadrant': {
        const Y = (v) => py(v), side = C(0x7c8791);
        for (const q of [-1, 1]) across(arch(Y(206), Y(6), 0, 0.074, 30), x + q * 0.0535 - 0.0065, x + q * 0.0535 + 0.0065, side);
        across(arch(Y(188), Y(24), 0, 0.048, 24), x - 0.047, x + 0.047, C(0x101214));
        // (the wedge behind them, falling to the panel)
        across([[Y(246), 0], [Y(178), 0], [Y(178), 0.044], [Y(186), 0.046], [Y(240), 0.008]], x - 0.040, x + 0.040, C(0x59626c));
        for (const q of [-1, 1]) across([[Y(244), 0], [Y(200), 0], [Y(200), 0.026], [Y(238), 0.005]], x + q * 0.053 - 0.0135, x + q * 0.053 + 0.0135, C(0x3c434a));
        for (const q of [-1, 1]) block(x + q * 0.067, Y(100), 0.0135, 0.200, 0, 0.003, 0.0006, C(0x646d78));
        // (the detents' names on the quadrants' rims)
        const rim = arch(Y(206), Y(6), 0, 0.074, 200), at = (yy) => rim.reduce((m, p) => (Math.abs(p[0] - yy) < Math.abs(m[0] - yy) ? p : m), rim[0]);
        [[30, 0], [48, 1], [68, 2], [148, 4], [176, 5]].forEach(([yy, n]) => { const p = at(Y(yy + 2.6)), t = at(Y(yy - 2.6)); for (const q of [-1, 1]) { const X = x + q * 0.0535, e = 0.0006; decal([[X - 0.006, p[0], p[1] + e], [X + 0.006, p[0], p[1] + e], [X + 0.006, t[0], t[1] + e], [X - 0.006, t[0], t[1] + e]], 10 + (n % 3) * 24 - 11.5, 20 + Math.floor(n / 3) * 10 - 4.6, 23, 9.2); } });
        break;
      }
      case 'thrust': {
        const W2 = mm(c.wide) / 2, out = c.x > plate.w / 2 ? 1 : -1;
        lever(0.030, () => {
          across([[y - 0.015, -0.01], [y + 0.015, -0.01], [y + 0.012, 0.105], [y - 0.012, 0.105]], x - W2 * 0.94, x + W2 * 0.94, black);
          lump(x, y, 0.114, W2, 0.0165, 0.0145, 0.38, C(0x1d1f22), 28, 12);
          lump(x, y + 0.019, 0.094, W2 * 0.8, 0.008, 0.010, 0.4, C(0x2a2d31), 20, 8);
          lump(x + out * (W2 + 0.0005), y, 0.114, 0.0025, 0.0055, 0.0055, 1, C(0xc22a1e), 14, 8);
        });
        break;
      }
      case 'sb': lever(0.060, () => { block(x, y, 0.0085, 0.012, -0.02, 0.050, 0.0008, black); lump(x, y, 0.066, 0.0135, 0.0095, 0.021, 0.5, black, 22, 12); lump(x, y - 0.001, 0.080, 0.0145, 0.0120, 0.007, 0.5, C(0x1d2024), 22, 8); }); break;
      case 'flaps': lever(0.060, () => { block(x, y, 0.011, 0.012, -0.02, 0.066, 0.0008, black); lump(x, y - 0.002, 0.074, 0.0250, 0.0120, 0.0085, 0.55, black, 26, 10); lump(x, y + 0.010, 0.050, 0.0225, 0.0075, 0.0065, 0.5, C(0x1d2024), 24, 8); }); break;
      case 'arcs': for (const q of [-1, 1]) across(arch(y - 0.041, y + 0.041, T_, 0.014, 18), x + q * 0.0255 - 0.0022, x + q * 0.0255 + 0.0022, C(0x9fabb5)); break;
      case 'hoop': for (const q of [-1, 1]) block(x, y + q * 0.0095, 0.0055, 0.004, T_, T_ + 0.014, 0.0004, C(0x9aa4ad)); block(x, y, 0.0055, 0.023, T_ + 0.0125, T_ + 0.0165, 0.0008, C(0x9aa4ad)); break;
      case 'handset':
        block(x, y, w * 0.94, h + 0.004, T_, T_ + 0.007, 0.002, C(0x23262a));
        part(c, 'cap', null, () => { lump(x, y, T_ + 0.017, w / 2, h / 2, 0.0095, 0.32, C(0x17191c), 36, 12); for (const q of [-1, 1]) drum(x + q * w * 0.36, y, 0.0125, 0.0115, T_ + 0.024, T_ + 0.0275, 22, C(0x24272b)); block(x - w * 0.10, y, 0.030, 0.012, T_ + 0.0255, T_ + 0.0272, 0.0008, C(0x2b2f34)); });
        break;
      case 'cord': { // (its coiled lead: a spring along a loop, its ends tucked under the handset)
        const N_ = 260, loops = 24, r = 0.0062, t = 0.0016;
        const mid = (u) => { const a = -0.35 + u * 5.6; return [x - 0.002 + Math.cos(a) * 0.044, y - 0.001 - Math.sin(a) * 0.015, T_ + 0.0075]; };
        const P_ = (u) => { const m = mid(u), m2 = mid(u + 1e-3), d = [m2[0] - m[0], m2[1] - m[1]], l = Math.hypot(...d), a = u * loops * 2 * Math.PI, n = [-d[1] / l, d[0] / l]; return new THREE.Vector3(m[0] + n[0] * r * Math.cos(a), m[1] + n[1] * r * Math.cos(a), m[2] + r * Math.sin(a)); };
        skin(N_, 5, (u, v) => { const p = P_(u), T = P_(u + 2e-4).sub(p).normalize(), n = new THREE.Vector3(0, 0, 1).cross(T).normalize(), b2 = T.clone().cross(n), a = -v * 2 * Math.PI; return p.addScaledVector(n, t * Math.cos(a)).addScaledVector(b2, t * Math.sin(a)).toArray(); }, C(0x15171a),
          (u, v) => { const p = P_(u), T = P_(u + 2e-4).sub(p).normalize(), n = new THREE.Vector3(0, 0, 1).cross(T).normalize(), b2 = T.clone().cross(n), a = -v * 2 * Math.PI; return n.multiplyScalar(Math.cos(a)).addScaledVector(b2, Math.sin(a)).toArray(); });
        break;
      }
      default:
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.06;
  return { geo, parts, own, rest: Float32Array.from(pos), restN: Float32Array.from(nor) };
}

// Where a lever is (forward: more): thrust (idle back, TOGA forward, reverse further back), speed brake, flaps
function leverAt(c) {
  const st = FG.pilot.state || {};
  if (c.lever === 'thrust') { const v = st.lever ?? 0; return v < 0 ? -0.35 - 0.3 * Math.min(1, -v) : -0.35 + 1.1 * v; }
  if (c.lever === 'sb') return 0.42 - 0.84 * Math.max(st.sb || 0, st.gs || 0);
  const n = Math.max(1, st.spec && st.spec.conf ? st.spec.conf.length - 1 : 4);
  return 0.48 - 0.96 * Math.min(1, (st.conf || 0) / n);
}

// A plate ready to mount: { mesh, panel (paint, controls), hit(what the ray met), tick(dt) → is anything moving }.
export function makePlate(plate, nEng, find) {
  const k = plate.bare && !plate.items.some((q) => q.k === 'text') ? 0.2 : (matchMedia('(pointer: coarse)').matches ? 2 : 3.4) * (plate.surf === 'ovh' ? 1 : 1.25) * (FG.panelScale || 1); // (pixels a millimetre; hardly any for a body without a picture)
  const W = Math.round(plate.w * k), H = Math.round((plate.h + (plate.extra || 0)) * k) + 8;
  const base = canvas(W, H), glow = canvas(W, H), b = base.getContext('2d'), g = glow.getContext('2d');
  const map = texture(base), glow3 = texture(glow);
  const cs = plate.items.map((it) => control(it, plate, find));
  const S = shape(plate, cs, W, H, k), face = ground(plate, cs, k, W, H);
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: glow3, emissive: 0x000000, vertexColors: true, roughness: 0.62, metalness: 0.05 });
  const mesh = new THREE.Mesh(S.geo, mat);
  const panel = { controls: cs.filter((c) => c.can), all: cs, id: plate.id, base, glow, k, sig: null,
    paint(force) {
      const sig = cs.map((c) => c.sig()).join('|') + (annTest() ? 'T' : annDim() ? 'D' : '');
      if (!force && sig === panel.sig) return false;
      panel.sig = sig; paint(plate, cs, b, g, k, W, H, face); map.needsUpdate = glow3.needsUpdate = true; return true;
    } };
  panel.paint(true);
  const P = S.geo.attributes.position, N = S.geo.attributes.normal;
  const target = (p, c) => (p.name === 'cap' ? -PRESS * (c.k === 'key' ? 0.55 : c.k === 'fire' ? 1.6 : 1) * (c.press0 > 0 ? 1 : c.isOn() && !c.u ? 0.35 : 0)
    : p.name === 'guard' ? (c.openT > 0 ? 1.95 : 0) : p.name === 'gate' ? (c.openT > 0 ? 1.7 : 0) : p.name === 'roll' ? c.value() * -0.45 : p.name === 'lever' ? leverAt(c)
    : p.name === 'turn' ? (c.angs ? c.angs[c.value()] : c.k === 'dim' ? -(-2.3 + 4.6 * c.level()) : -selAng(c.value(), c.opts.length))
    : (() => { const n = c.opts.length; return n > 1 ? 0.42 - (0.84 * c.value()) / (n - 1) : 0; })());
  // (a: z for a cap; an angle otherwise: a guard about its hinge, a toggle across, a knob about its axis)
  const pose = (p, a) => {
    for (let i = p.a; i < p.b; i++) {
      const j = i * 3; let x = S.rest[j], y = S.rest[j + 1], z = S.rest[j + 2], nx = S.restN[j], ny = S.restN[j + 1], nz = S.restN[j + 2];
      if (p.name === 'cap') z += a;
      else { const c = Math.cos(a), s = Math.sin(a);
        if (p.name === 'turn') { const dx = x - p.pivot[0], dy = y - p.pivot[1]; x = p.pivot[0] + c * dx - s * dy; y = p.pivot[1] + s * dx + c * dy; [nx, ny] = [c * nx - s * ny, s * nx + c * ny]; }
        else if (p.name === 'gate') { const dx = x - p.pivot[0], dz = z - p.pivot[1]; x = p.pivot[0] + c * dx - s * dz; z = p.pivot[1] + s * dx + c * dz; [nx, nz] = [c * nx - s * nz, s * nx + c * nz]; }
        else { const q = s, dy = y - p.pivot[0], dz = z - p.pivot[1]; z = p.pivot[1] - q * dy + c * dz; y = p.pivot[0] + c * dy + q * dz; [ny, nz] = [c * ny + q * nz, -q * ny + c * nz]; } }
      P.array[j] = x; P.array[j + 1] = y; P.array[j + 2] = z; N.array[j] = nx; N.array[j + 1] = ny; N.array[j + 2] = nz;
    }
  };
  const tick = (dt) => {
    let moved = false, busy = false;
    for (const c of cs) { if (c.press0 > 0) { c.press0 -= dt; busy = true; } if (c.openT > 0) { c.openT -= dt; busy = true; } }
    for (const p of S.parts) {
      const to = target(p, p.c);
      if (p.at === to) continue;
      const rate = p.name === 'cap' ? 0.022 : 0.055, eps = p.name === 'cap' ? 2e-5 : 2e-3;
      p.at = Number.isNaN(p.at) || Math.abs(to - p.at) < eps ? to : p.at + (to - p.at) * (1 - Math.exp(-dt / rate));
      pose(p, p.at); moved = true; if (p.at !== to) busy = true;
    }
    if (moved) { P.needsUpdate = true; N.needsUpdate = true; }
    return busy;
  };
  tick(1);
  const inv = new THREE.Matrix4(), q = new THREE.Vector3();
  const hit = (h) => {
    const c = cs[S.own[h.face.a]];
    if (!c) return null;
    q.copy(h.point).applyMatrix4(inv.copy(mesh.matrixWorld).invert());
    const cl = (v) => Math.max(-1, Math.min(1, v));
    return { c, fx: cl(((q.x * 1000 + plate.w / 2) - c.x) / (c.w / 2)), fy: cl(((plate.h / 2 - q.y * 1000) - c.y) / (c.h / 2)), panel };
  };
  return { plate, mesh, mat, panel, hit, tick, shape: S };
}
// The light where a plate is (7 x 7 from its top left corner, worked out by tools/build_a350_cabin.py), on its corners.
function shade(plate, S, L) {
  const P = S.geo.attributes.position, C = S.geo.attributes.color, at = (i, j) => L[Math.max(0, Math.min(6, j)) * 7 + Math.max(0, Math.min(6, i))];
  for (let i = 0; i < P.count; i++) {
    const x = (P.getX(i) * 1000 / plate.w + 0.5) * 7 - 0.5, y = (0.5 - P.getY(i) * 1000 / plate.h) * 7 - 0.5, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b;
    const l = (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v;
    C.setXYZ(i, C.getX(i) * l, C.getY(i) * l, C.getZ(i) * l);
  }
}
export function makePlates(nEng, light) { const find = finder(nEng); return plates(nEng).map((p) => { const q = makePlate(p, nEng, find); if (light && light[p.id]) shade(p, q.shape, light[p.id]); return q; }); }
