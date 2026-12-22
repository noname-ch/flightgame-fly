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

  // ----- the pedestal's front: the MCDUs are FlightGear's; the radios and the engine and ECAM panel behind them -----
  for (const i of [0, 1]) {
    const x0 = i ? 368 : 6, X = (k) => x0 + k;
    add(`ped.rmp-${i + 1}`, 'fore', x0, 254, 146, 144, [
      ['VHF', 'HF', 'TEL', 'SQWK', 'USER', 'MENU', 'NAV'].map((l, k) => key(X(17 + k * 18.6), 262, l, { w: 15, h: 6 })),
      { k: 'win', x: X(73), y: 289, w: 92, h: 36, label: `RMP ${i + 1}`, rmp: i },
      ['VHF1', 'VHF2', 'VHF3'].map((l, k) => key(X(14), 277 + k * 12, l.replace('VHF', 'V'), { id: l, w: 11, h: 8, use: U('rmp', `${l}: tune`, i) })),
      key(X(132), 277, '⇄', { id: 'transfer', w: 11, h: 8, use: U('rmp', 'TRANSFER', i) }), key(X(132), 289, '▲', { w: 11, h: 8, id: 'up', use: U('rmp', 'Tuning', i), up: 1 }), key(X(132), 301, '▼', { w: 11, h: 8, id: 'down', use: U('rmp', 'Tuning', i), up: -1 }),
      ['VHF 1', 'VHF 2', 'VHF 3', 'HF 1', 'HF 2', 'TEL', 'INT', 'CAB', 'PA'].map((l, k) => dim(X(14 + (k % 3) * 17), 326 + Math.floor(k / 3) * 24, l, { id: `vol-${l}`, w: 11, h: 11, small: true, black: true })),
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'CLR'].map((l, k) => key(X(66 + (k % 3) * 14), 322 + Math.floor(k / 3) * 13, l, { w: 11, h: 10 })),
      dim(X(126), 328, 'BRT', { w: 13, h: 13, small: true, black: true }), tog(X(126), 360, 'INT/RAD', ['INT', '', 'RAD'], { w: 10 }), key(X(80), 386, 'VOICE', { w: 26, h: 8 }), key(X(124), 386, 'RESET', { w: 24, h: 8 })]);
  }
  {
    const pages = ['ENG', 'BLEED', 'PRESS', 'ELEC', 'HYD', 'FUEL', 'APU', 'COND', 'DOOR', 'WHEEL', 'F/CTL', 'CRUISE', 'STS', 'ALL', 'C/B', 'VIDEO', 'MORE'];
    const where = [[249, 318], [270, 318], [238.5, 334], [259.5, 334], [280.5, 334], ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => [228 + c * 21, 353 + r * 16]))];
    const mx = n4 ? [178, 212, 308, 342] : [193, 327];
    add('ped.eng-ecam', 'fore', 154, 245, 212, 153, [
      E.map((i) => tog(mx[i], 272, `ENG ${i + 1}`, ONOFF, { id: `master-${i + 1}`, w: 20, h: 30, big: true, use: U('engPanel', `ENG MASTER ${i + 1}`) })),
      sel(260, 278, 'ENG START', ['CRANK', 'NORM', 'IGN START'], { use: U('engPanel', 'ENG MODE') }), line([[162, 300], [358, 300]]),
      E.map((i) => ({ k: 'lamp', x: (n4 ? [178, 212, 308, 342] : [216, 304])[i], y: n4 ? 294 : 272, w: 13, h: n4 ? 7 : 11, use: U('engPanel', `ENG ${i + 1}: FIRE`) })),
      key(206, 314, 'T.O CONFIG', { w: 22, h: 10, use: U('ecp', 'TO CONFIG'), ecp: 'T.O CONFIG' }), key(206, 336, 'ABN PROC', { w: 22, h: 10 }), key(314, 314, 'EMER CANC', { w: 24, h: 11, col: RED, use: U('ecp', 'EMER CANC') }), key(314, 336, 'RCL', { w: 22, h: 10, use: U('ecp', 'RCL') }),
      key(172, 385, 'CLR', { id: 'clr-l', w: 18, h: 12, use: U('ecp', 'CLR') }), key(348, 385, 'CLR', { id: 'clr-r', w: 18, h: 12, use: U('ecp', 'CLR') }),
      pages.map((l, k) => key(where[k][0], where[k][1], l, { w: 18, h: 11, use: ['C/B', 'VIDEO', 'MORE'].includes(l) ? null : U('ecp', l) })),
      dim(196, 366, 'E/WD', { use: U('dispBright', 'UPPER DISP') }), dim(328, 366, 'SD', { use: U('dispBright', 'LOWER DISP') }), rp(172, 326, 'VOLUME', { w: 9 }), rp(348, 326, 'SPKR', { w: 9 })]);
  }
  // ----- the pedestal behind the step -----
  add('ped.spd-brk', 'aft', 10, 3, 148, 82, [text(74, 42, 'SPEED'), text(74, 47, 'BRAKE'), pb(40, 20, 'GND SPLR', { h: 13 }), { k: 'slot', x: 123, y: 48, w: 12, h: 66 }, ['RET', '1/2', 'FULL'].map((l, i) => text(141, 20 + i * 28, l, 3))]);
  add('ped.surv', 'aft', 160, 3, 140, 82, [text(230, 9, 'SURV / TCAS'),
    sel(186, 20, 'XPDR', ['STBY', 'AUTO', 'ON'], { small: true, w: 15, h: 15, use: U('xpdr', 'XPDR:') }), sel(186, 45, 'TCAS', ['STBY', 'TA', 'TA/RA'], { small: true, w: 15, h: 15, use: U('xpdr', 'TCAS: STBY') }), sel(186, 70, 'TFC', ['THRT', 'ALL', 'ABV', 'BLW'], { small: true, w: 15, h: 15, use: U('xpdr', 'TCAS TRAFFIC') }),
    dim(276, 20, 'WXR TILT', { small: true }), dim(276, 45, 'WXR GAIN', { small: true }), dim(276, 70, 'TERR', { small: true }),
    win(231, 24, 38, 11, { label: 'ATC CODE', id: 'code', use: U('xpdr', 'Transponder code') }), pb(218, 46, 'IDENT', { h: 11, use: U('xpdr', 'IDENT') }), pb(245, 46, 'ALT RPTG', { h: 11, use: U('xpdr', 'ALT RPTG') }), pb(218, 69, 'WXR', { h: 11 }), pb(245, 69, 'PRED W/S', { h: 11 })]);
  add('ped.flaps', 'aft', 302, 3, 148, 92, [text(420, 48, 'FLAPS'), { k: 'slot', x: 364, y: 52, w: 14, h: 76 }, ['0', '1', '2', '3', 'FULL'].map((l, i) => text(394, 20 + i * 16, l, 3.4))]);
  add('ped.park-brk', 'aft', 10, 87, 290, 146, [line([[16, 142], [294, 142]]), line([[118, 146], [118, 228]]), line([[212, 92], [212, 228]]),
    sel(50, 116, 'PARK BRK', ['OFF', 'ON'], { big: true, w: 34, h: 34, park: true }), rp(106, 116, 'ACCU'), { k: 'disc', x: 166, y: 116, r: 20 },
    text(66, 149, 'L/G GRVTY EXTN'), pb(66, 190, '', { id: 'lg-gravity', w: 46, h: 34, g: YELLOW, leg: 'DOWN' }),
    dim(142, 170, 'MAIN PNL'), dim(184, 170, 'PED LT'), dim(142, 208, 'FLOOD'), dim(184, 208, 'READING'), text(163, 149, 'CKPT LT'),
    sel(243, 122, 'RUDDER TRIM', ['NOSE L', '', 'NOSE R'], { big: true, w: 30, h: 30, spring: true }), pb(236, 206, 'RESET', { g: null }), tog(276, 192, 'COCKPIT DOOR', ['UNLOCK', 'NORM', 'LOCK'], { spring: false })]);
  add('ped.blank', 'aft', 302, 97, 148, 62, [pb(330, 128, 'PRINTER'), pb(362, 128, 'PAPER')]);
  add('ped.door', 'aft', 10, 235, 290, 124, [['CAM 1', 'CAM 2', 'CAM 3', 'VIDEO'].map((l, i) => pb(116 + i * 24, 254, l, { h: 13 }))]);
  {
    const X = (k) => 302 + k;
    add('ped.rmp-3', 'aft', 302, 161, 148, 198, [
      ['VHF', 'HF', 'TEL', 'SQWK', 'USER', 'MENU', 'NAV'].map((l, k) => key(X(18 + k * 18.6), 172, l, { w: 15, h: 7 })), { k: 'win', x: X(74), y: 216, w: 96, h: 56, label: 'RMP 3', rmp: 2 },
      [0, 1, 2, 3].map((k) => [key(X(14), 194 + k * 14, `L${k + 1}`, { w: 11, h: 9 }), key(X(134), 194 + k * 14, `R${k + 1}`, { w: 11, h: 9 })]),
      ['VHF 1', 'VHF 2', 'VHF 3', 'HF 1', 'HF 2', 'TEL', 'INT', 'CAB', 'PA'].map((l, k) => dim(X(16 + (k % 3) * 17), 262 + Math.floor(k / 3) * 30, l, { id: `vol-${l}`, w: 11, h: 11, small: true, black: true })),
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'CLR'].map((l, k) => key(X(68 + (k % 3) * 14), 258 + Math.floor(k / 3) * 13, l, { w: 11, h: 10 })),
      dim(X(126), 262, 'BRT', { w: 13, h: 13, small: true, black: true }), tog(X(126), 298, 'INT/RAD', ['INT', '', 'RAD'], { w: 10 }), key(X(82), 326, 'VOICE', { w: 26, h: 9 }), key(X(122), 326, 'RESET', { w: 24, h: 9 })]);
  }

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

// a control: what it shows, what a click on it does
function control(it, plate, find) {
  const c = { ...it, x: it.x - plate.x, y: it.y - plate.y, press0: 0, open: 0, openT: 0, ang: null };
  c.id = `${plate.id}.${slug(it.id || it.label || it.k)}`;
  c.u = find(it.use);
  const can = ['pb', 'rp', 'key', 'sel', 'dim', 'tog', 'fire'].includes(it.k) || (it.k === 'win' && !!c.u);
  const s = can ? slot(c.id) : { n: 0, on: false, at: null }, u = c.u;
  const nOpt = it.opts ? it.opts.length : 0;
  const cur = () => { // (a selector's or toggle's position)
    if (it.park) return FG.pilot.state && FG.pilot.state.parking ? 1 : 0;
    if (u && u.opts) return Math.max(0, u.opts.findIndex((o) => String(o[0]) === String(u.get())));
    return s.at ?? (it.spring || nOpt === 3 || it.opts[1] === 'OFF' ? 1 : 0);
  };
  c.value = () => (it.opts ? cur() : it.k === 'dim' ? c.level() : null);
  c.level = () => (u && u.get ? u.get() : s.at ?? 0.7);
  c.isOn = () => (it.k === 'pb' || it.k === 'rp' || it.k === 'key' ? (u ? !!(u.bot && u.bot() && u.bot().on) : s.on) : false);
  c.lit = () => !!(u && u.lit && u.lit()); // (a FIRE pushbutton's light)
  // the two legends of a pushbutton
  c.legends = () => {
    if (u && (u.top || u.bot)) return [u.top && u.top(), u.bot && u.bot()];
    return [null, { t: it.leg || 'ON', col: it.leg === 'OFF' ? 'white' : 'blue', on: s.on }];
  };
  const works = !!u || !!it.park;
  c.tip = () => { const t = u && (typeof u.tip === 'function' ? u.tip() : u.tip); return `${t || it.label || 'Pushbutton'}${it.g ? ' (guarded)' : ''}`; };
  c.click = (o = {}) => {
    c.press0 = 0.13;
    if (it.g != null) c.openT = 2.2;
    const step = (d, n) => Math.max(0, Math.min(n - 1, cur() + d));
    if (it.park) { if (step(o.wheel ? (o.wheel > 0 ? 1 : -1) : cur() ? -1 : 1, 2) !== cur()) FG.pilot.state.parking = !FG.pilot.state.parking; }
    else if (u) {
      if (it.k === 'tog') u.click({ ...o, fy: o.fy ?? -1 });
      else if (it.up) u.click({ ...o, fx: it.up });
      else u.click(o);
    } else if (it.opts) {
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
    if (it.k === 'pb' || it.k === 'rp' || it.k === 'key' || it.k === 'lamp') return JSON.stringify(c.legends());
    if (it.k === 'fire') return u ? u.sig() : '';
    if (it.k === 'win') return it.rmp != null ? JSON.stringify(rmpText(it.rmp)) : u ? u.sig() : '';
    return '';
  };
  return c;
}
const rmpText = (i) => {
  const S = FG.systems && FG.systems.ready && FG.systems.ready() ? FG.systems.S : null, R = S && S.radio;
  const r = R && R.rmp[Math.min(i, R.rmp.length - 1)];
  return R ? ['VHF1', 'VHF2', 'VHF3'].map((k) => [k, R.vhf[k].act.toFixed(3), R.vhf[k].stby.toFixed(3), !!r && r.sel === k]) : [];
};

function paint(plate, cs, b, g, k, W, H) {
  const mm = (c) => { c.setTransform(k, 0, 0, k, 0, 0); };
  b.setTransform(1, 0, 0, 1, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  b.fillStyle = '#fff'; b.fillRect(0, 0, W, H); // (the strip under the picture stays white: what is only coloured)
  mm(b); mm(g);
  b.fillStyle = FACE[plate.surf]; b.fillRect(0, 0, plate.w, plate.h);
  const say = (x, y, t, size, col = '#eef2f6', weight = 600, only = null) => {
    if (!t) return;
    for (const c of only ? [only] : [b, g]) { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = c === b ? col : col === '#eef2f6' ? '#b9c4cf' : col; c.fillText(t, x, y); }
  };
  // the fasteners, a quarter turn each
  const nx = plate.w > 250 ? 3 : 2, ny = plate.h > 150 ? 3 : 2;
  if (plate.h > 40 && plate.w > 60) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (i > 0 && i < nx - 1) continue;
    const x = 4 + (plate.w - 8) * i / (nx - 1), y = 5 + (plate.h - 10) * j / (ny - 1);
    b.fillStyle = '#23272c'; b.beginPath(); b.arc(x, y, 2.3, 0, 7); b.fill();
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
      case 'vtext': [...c.t].forEach((l, i) => say(x, y + (i - (c.t.length - 1) / 2) * 5.6, l, 4.6)); break;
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
        if (c.rmp != null) rmpText(c.rmp).forEach(([n, a, s, on], i) => { const yy = y + (i - 1) * h * 0.31, f = Math.min(h * 0.2, w * 0.086); digits(x - w * 0.46, yy, a, f, '#e9edf1', 'left'); digits(x, yy, n, f * 0.7, on ? '#30d158' : '#8d96a0'); digits(x + w * 0.46, yy, s, f, on ? '#3ccfff' : '#8d96a0', 'right'); });
        else if (c.u) { const S = FG.systems && FG.systems.ready && FG.systems.ready() ? FG.systems.S : null; digits(x, y + 0.4, S && S.radio ? S.radio.xpdr.code : '----', h * 0.8, '#f2b35a'); }
        break;
      }
      case 'pb': case 'rp': case 'key': {
        const round = c.k === 'rp', small = c.k === 'key';
        if (!small && !round) { b.strokeStyle = '#dfe5ea'; b.lineWidth = 0.6; b.strokeRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6); }
        b.fillStyle = c.col ? hex(c.col) : '#101215'; if (round) { b.beginPath(); b.arc(x, y, w / 2 + 0.4, 0, 7); b.fill(); } else b.fillRect(x - w / 2 - 0.3, y - h / 2 - 0.3, w + 0.6, h + 0.6);
        if (small) { const lit = c.isOn(); say(x, y + 0.2, c.ecp || c.text, Math.min(h * 0.55, (w * 1.2) / Math.max(1.8, (c.ecp || c.text).length)), lit ? '#4be07a' : '#eef2f6'); }
        else if (!round) legend(x, y, w * 0.94, h * 0.94, c.legends());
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
        if (c.k === 'sel') c.opts.forEach((l, i) => { const a = selAng(i, c.opts.length); say(x + Math.sin(a) * (r + 4.4 + 0.75 * l.length), y - Math.cos(a) * (r + 3.4), l, 2.7); b.strokeStyle = '#dfe5ea'; b.lineWidth = 0.6; b.beginPath(); b.moveTo(x + Math.sin(a) * (r + 0.6), y - Math.cos(a) * (r + 0.6)); b.lineTo(x + Math.sin(a) * (r + 1.8), y - Math.cos(a) * (r + 1.8)); b.stroke(); });
        else if (c.k === 'dim' && !c.black) { b.strokeStyle = '#dfe5ea'; b.lineWidth = 0.6; b.beginPath(); b.arc(x, y, r + 1.8, Math.PI * 0.8, Math.PI * 2.2); b.stroke(); }
        else if (c.k === 'tog') c.opts.forEach((l, i) => say(x + (c.big ? 0 : 0), y - h / 2 - 1.2 + (i / Math.max(1, c.opts.length - 1)) * (h + 2.4), i === 0 || i === c.opts.length - 1 ? l : '', 2.6));
        say(x, c.k === 'tog' ? y - h / 2 - 5.2 : c.k === 'sel' ? y - r - 7.4 : plate.surf.startsWith('gs') || plate.surf === 'ovh' ? y - r - 4.4 : y + r + (c.black ? 2.6 : 3.6), c.label, c.black ? 2.3 : Math.min(3.1, 34 / Math.max(6, c.label.length) + 0.4));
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
  const part = (c, name, pivot, make) => { const a = pos.length / 3; make(); parts.push({ c, name, a, b: pos.length / 3, pivot, at: NaN }); };

  const face = C(FACE[plate.surf]), edge = face.clone().multiplyScalar(0.62);
  // the plate: a chamfer round it so that its edge catches the light
  block(0, 0, plate.w / 1000, plate.h / 1000, 0, T_ - 0.0008, 0, edge); block(0, 0, plate.w / 1000, plate.h / 1000, T_ - 0.0008, T_, 0.0008, face.clone().multiplyScalar(1.25), true);
  const beige = C(0xd9d2bd), dark = C(0x1a1c1f), knob = C(0x2a2d31), steel = C(0xb9c0c8);
  cs.forEach((c, i) => {
    who = c.can ? i : -1;
    const x = px(c.x), y = py(c.y), w = (c.w || 0) / 1000, h = (c.h || 0) / 1000, r = w / 2;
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
    } else if (c.k === 'win' && c.can) block(x, y, w, h, T_, T_ + 0.0002, 0, dark, true); // (a window to click on)
    else if (c.k === 'key') part(c, 'cap', null, () => block(x, y, w, h, T_ - 0.002, T_ + 0.0026, 0.0006, c.col ? C(c.col) : dark, true));
    else if (c.k === 'rp') { drum(x, y, r + 0.0018, r + 0.0014, T_, T_ + 0.0016, 18, C(0x8d949c)); part(c, 'cap', null, () => drum(x, y, r, r - 0.0004, T_ - 0.002, T_ + 0.0048, 18, c.col ? C(c.col) : dark, true)); }
    else if (c.k === 'sel' || c.k === 'dim') {
      const K = c.black ? knob : beige, tall = c.black ? 0.011 : c.big ? 0.014 : 0.0125, R = c.small && !c.black ? r * 0.82 : r;
      drum(x, y, R + 0.0012, R + 0.0006, T_, T_ + 0.0014, 20, C(0x33383e));
      part(c, 'turn', [x, y], () => {
        drum(x, y, R * 0.92, R * 0.84, T_ + 0.0012, T_ + tall * (c.k === 'sel' ? 0.55 : 1), 20, K);
        if (c.k === 'sel') { block(x, y, R * 0.62, R * 1.95, T_ + tall * 0.5, T_ + tall, 0.0008, K); block(x, y + R * 0.52, 0.0012, R * 0.8, T_ + tall, T_ + tall + 0.0003, 0, dark); }
        else block(x, y + R * 0.45, 0.0012, R * 0.7, T_ + tall, T_ + tall + 0.0003, 0, c.black ? white : dark);
      });
    } else if (c.k === 'tog') {
      const q = c.big ? 1.7 : 1;
      if (c.big) block(x, y, w * 0.9, h * 0.72, T_, T_ + 0.0012, 0.0004, C(0x15171a));
      drum(x, y, 0.0048 * q, 0.0044 * q, T_, T_ + 0.0026, 12, steel);
      part(c, 'tip', [y, T_ + 0.002], () => { drum(x, y, 0.0015 * q, 0.0024 * q, T_ + 0.002, T_ + 0.0145 * q, 10, steel); if (c.big) block(x, y, 0.017, 0.011, T_ + 0.0225, T_ + 0.031, 0.0012, C(0xe4e7ea)); });
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.03;
  return { geo, parts, own, rest: Float32Array.from(pos), restN: Float32Array.from(nor) };
}

// A plate ready to mount: { mesh, panel (paint, controls), hit(what the ray met), tick(dt) → is anything moving }.
export function makePlate(plate, nEng, find) {
  const k = (matchMedia('(pointer: coarse)').matches ? 2 : 3.4) * (plate.surf === 'ovh' ? 1 : 1.25) * (FG.panelScale || 1); // (pixels a millimetre)
  const W = Math.round(plate.w * k), H = Math.round(plate.h * k) + 8;
  const base = canvas(W, H), glow = canvas(W, H), b = base.getContext('2d'), g = glow.getContext('2d');
  const map = texture(base), glow3 = texture(glow);
  const cs = plate.items.map((it) => control(it, plate, find));
  const S = shape(plate, cs, W, H, k);
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: glow3, emissive: 0x000000, vertexColors: true, roughness: 0.62, metalness: 0.05 });
  const mesh = new THREE.Mesh(S.geo, mat);
  const panel = { controls: cs.filter((c) => c.can), all: cs, id: plate.id, base, glow, k, sig: null,
    paint(force) {
      const sig = cs.map((c) => c.sig()).join('|') + (annTest() ? 'T' : annDim() ? 'D' : '');
      if (!force && sig === panel.sig) return false;
      panel.sig = sig; paint(plate, cs, b, g, k, W, H); map.needsUpdate = glow3.needsUpdate = true; return true;
    } };
  panel.paint(true);
  const P = S.geo.attributes.position, N = S.geo.attributes.normal;
  const target = (p, c) => (p.name === 'cap' ? -PRESS * (c.k === 'key' ? 0.55 : c.k === 'fire' ? 1.6 : 1) * (c.press0 > 0 ? 1 : c.isOn() && !c.u ? 0.35 : 0)
    : p.name === 'guard' ? (c.openT > 0 ? 1.95 : 0) : p.name === 'turn' ? (c.k === 'dim' ? -(-2.3 + 4.6 * c.level()) : -selAng(c.value(), c.opts.length))
    : (() => { const n = c.opts.length; return n > 1 ? 0.42 - (0.84 * c.value()) / (n - 1) : 0; })());
  // (a: z for a cap; an angle otherwise: a guard about its hinge, a toggle across, a knob about its axis)
  const pose = (p, a) => {
    for (let i = p.a; i < p.b; i++) {
      const j = i * 3; let x = S.rest[j], y = S.rest[j + 1], z = S.rest[j + 2], nx = S.restN[j], ny = S.restN[j + 1], nz = S.restN[j + 2];
      if (p.name === 'cap') z += a;
      else { const c = Math.cos(a), s = Math.sin(a);
        if (p.name === 'turn') { const dx = x - p.pivot[0], dy = y - p.pivot[1]; x = p.pivot[0] + c * dx - s * dy; y = p.pivot[1] + s * dx + c * dy; [nx, ny] = [c * nx - s * ny, s * nx + c * ny]; }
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
export function makePlates(nEng) { const find = finder(nEng); return plates(nEng).map((p) => makePlate(p, nEng, find)); }
