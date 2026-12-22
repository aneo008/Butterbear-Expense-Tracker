import { describe, it, expect } from 'vitest';
import { parseItemSvg, validateItemSvg, buildItemArt } from './gen-items.mjs';

const wrap = (inner, vb = '0 0 240 260') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
const SLEEVE_IDS = [
  'sleeve-right-rest', 'sleeve-right-waveHalf', 'sleeve-right-waveUp', 'sleeve-right-up',
  'sleeve-left-rest', 'sleeve-left-up', 'sleeve-right-back', 'sleeve-left-back',
];
const sleeves = SLEEVE_IDS.map(id => `<g id="${id}"><circle r="1" data-k="${id}"/></g>`).join('');

describe('parseItemSvg', () => {
  it('returns front and back groups, keeping nested groups and ignoring the guide', () => {
    const r = parseItemSvg(wrap('<g id="guide"><ellipse/></g><g id="front"><g opacity="0.5"><rect/></g><circle/></g><g id="back"><path/></g>'), 'x.svg');
    expect(r.viewBox).toBe('0 0 240 260');
    expect(r.groups.front).toBe('<g opacity="0.5"><rect/></g><circle/>');
    expect(r.groups.back).toBe('<path/>');
    expect(r.groups.guide).toBeUndefined();
  });
});

describe('validateItemSvg', () => {
  const ok = wrap('<g id="front"><rect/></g>');
  const errs = (svg, held = false) => validateItemSvg(svg, 'hat.svg', { held });
  const bad = [
    ['missing front', wrap('<g id="back"><rect/></g>')],
    ['wrong viewBox', wrap('<g id="front"><rect/></g>', '0 0 100 100')],
    ['mixed-case script', wrap('<g id="front"><Script>alert(1)</Script></g>')],
    ['embedded image', wrap('<g id="front"><image href="a.png"/></g>')],
    ['event attribute', wrap('<g id="front"><rect onclick="x"/></g>')],
    ['external xlink', wrap('<g id="front"><use xlink:href="https://x/a.svg#p"/></g>')],
    ['external url()', wrap('<g id="front"><rect fill="url(https://x)"/></g>')],
    ['style block', wrap('<style>rect{fill:red}</style><g id="front"><rect/></g>')],
    ['foreignObject', wrap('<g id="front"><foreignObject/></g>')],
    ['single-quoted external href', wrap("<g id=\"front\"><use href='https://evil/x.svg#p'/></g>")],
    ['unquoted external xlink', wrap('<g id="front"><use xlink:href=https://evil/x.svg#p /></g>')],
    ['feImage', wrap('<filter id="f"><feImage href="#p"/></filter><g id="front"><rect filter="url(#f)"/></g>')],
  ];
  for (const [name, svg] of bad) {
    it(`rejects ${name}, naming the file`, () => {
      const e = errs(svg);
      expect(e.length).toBeGreaterThan(0);
      expect(e.join(' ')).toContain('hat.svg');
    });
  }
  it('rejects a held item on the body grid', () => {
    expect(errs(ok, true).length).toBeGreaterThan(0);
  });
  it('accepts a held item on the held grid', () => {
    expect(errs(wrap('<g id="front"><rect/></g>', '-21 -21 42 42'), true)).toEqual([]);
  });
  it('names the missing ids of a partial sleeve set', () => {
    const e = errs(wrap('<g id="front"><rect/></g><g id="sleeve-right-rest"><rect/></g>')).join(' ');
    expect(e).toContain('sleeve-left-up');
    expect(e).toContain('sleeve-right-waveUp');
  });
  it('accepts local references', () => {
    expect(errs(wrap('<defs><linearGradient id="g1"/></defs><g id="front"><rect fill="url(#g1)"/><use href="#p"/></g>'))).toEqual([]);
  });
  it('accepts a full sleeve set', () => {
    expect(errs(wrap('<g id="front"><rect/></g>' + sleeves))).toEqual([]);
  });
});

describe('buildItemArt', () => {
  it('maps sleeve groups onto the sleeve set', () => {
    const art = buildItemArt([{ id: 'top', text: wrap('<g id="front"><rect/></g>' + sleeves), held: false }]);
    expect(art.top.front).toBe('<rect/>');
    expect(art.top.back).toBeUndefined();
    expect(art.top.sleeves.right.waveUp).toContain('sleeve-right-waveUp');
    expect(art.top.sleeves.left.up).toContain('sleeve-left-up');
    expect(art.top.sleeves.rightBack).toContain('sleeve-right-back');
  });
  it('throws listing every bad file', () => {
    expect(() => buildItemArt([
      { id: 'a', text: wrap('<g id="back"/>'), held: false },
      { id: 'b', text: wrap('<g id="front"><script/></g>'), held: false },
    ])).toThrow(/a\.svg[\s\S]*b\.svg/);
  });
});

it('rejects a gradient that would disappear when the front layer is extracted', () => {
  const text = wrap('<defs><linearGradient id="fade"/></defs><g id="front"><rect fill="url(#fade)"/></g>');
  expect(() => buildItemArt([{ id: 'hat', text, held: false }])).toThrow(/hat.svg.*front.*#fade/);
});

it('retains local definitions inside the exported layer', () => {
  const front = '<defs><path id="petal" d="M0 0L1 1"/></defs><use href="#petal"/>';
  const text = wrap('<g id="front">' + front + '</g>');
  expect(buildItemArt([{ id: 'hat', text, held: false }]).hat.front).toBe(front);
});

it('ignores commented-out layers', () => {
  const text = wrap('<!-- <g id="front"><circle/></g> -->');
  expect(validateItemSvg(text, 'hat.svg', { held: false })).toContain('hat.svg: has no <g id="front">');
});

it.each(['<svg:animate/>', '<set/>', '<rect style="fill:blue"/>', '<?xml-stylesheet?>'])(
  'rejects unsupported active markup %s',
  markup => {
    const text = wrap('<g id="front">' + markup + '</g>');
    expect(validateItemSvg(text, 'hat.svg', { held: false }).length).toBeGreaterThan(0);
  }
);
