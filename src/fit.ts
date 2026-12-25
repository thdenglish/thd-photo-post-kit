// Measures text with the real font and picks the largest size that fits. Never shrinks below min: asks for shorter text instead.
import latin from './fonts/inter-latin-wght-normal.woff2';
import cyrillic from './fonts/inter-cyrillic-wght-normal.woff2';

const face = (src: string, unicodeRange: string) => new FontFace('Inter', `url(${src}) format('woff2')`, {weight: '100 900', unicodeRange});
export const fontReady: Promise<void> = typeof document === 'undefined' ? Promise.resolve() : Promise.all(
  [face(latin, 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+20AC,U+2122,U+2212'), face(cyrillic, 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116')]
    .map(async (f) => { (document.fonts as unknown as {add: (x: FontFace) => void}).add(await f.load()); }),
).then(() => undefined);

let ctx: CanvasRenderingContext2D | null = null;
export const wrap = (text: string, o: {max: number; min: number; width: number; height: number; rows?: number; weight?: number; line?: number; balance?: boolean}) => {
  ctx ??= document.createElement('canvas').getContext('2d')!;
  const line = o.line ?? 1.3, weight = o.weight ?? 500;
  for (let size = o.max; size >= o.min; size -= 2) {
    ctx.font = `${weight} ${size}px Inter`;
    const split = (width: number) => text.split('\n').flatMap((part) => part.split(/ +/).reduce<string[]>((all, word) => {
      const next = all.length ? `${all[all.length - 1]} ${word}` : word;
      if (all.length && ctx!.measureText(next).width <= width) all[all.length - 1] = next; else all.push(word);
      return all;
    }, []));
    let lines = split(o.width);
    // Titles: even lines, so that no short word is left alone on the last one
    if (o.balance && lines.length > 1) for (let w = o.width - 20; w > o.width * 0.4; w -= 20) { const next = split(w); if (next.length > lines.length) break; lines = next; }
    if (lines.length <= (o.rows ?? 99) && lines.length * size * line <= o.height && lines.every((l) => ctx!.measureText(l).width <= o.width)) return {size, lines, height: lines.length * size * line};
  }
  throw new Error(`text does not fit, make it shorter: "${text.slice(0, 50)}"`);
};
