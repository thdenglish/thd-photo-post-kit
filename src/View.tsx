// One slide. The same layouts serve the 1080×1350 post and the 1080×1920 video.
import {Easing, Img, interpolate, staticFile} from 'remotion';
import {wrap} from './fit';
import type {Brand, Photo, Slide} from './types';

const W = 1080, X = 60, INNER = W - X * 2;
const ease = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)} as const;

const Picture: React.FC<{photo: Photo; x: number; y: number; w: number; h: number; zoom?: number; hide: string}> = ({photo, x, y, w, h, zoom = 1, hide}) => {
  const [pw, ph] = photo.size!, k = Math.max(w / pw, h / ph) * zoom, sw = pw * k, sh = ph * k;
  const [fx, fy] = (photo.focus ?? '50% 50%').split(' ').map((v) => parseFloat(v) / 100);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: (w - sw) * fx, top: (h - sh) * fy, width: sw, height: sh}}>
        <Img src={staticFile(photo.file)} style={{width: '100%', height: '100%', display: 'block'}} />
        {(photo.cover ?? []).map((b, i) => <div key={i} style={{position: 'absolute', left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`, background: hide}} />)}
      </div>
    </div>
  );
};

/** t: seconds since the slide appeared; Infinity means a still picture. */
export const View: React.FC<{slide: Slide; brand: Brand; height: number; t: number; seconds: number}> = ({slide: s, brand, height: H, t, seconds}) => {
  const tall = H > 1500, still = !Number.isFinite(t);
  const bg = brand.colors?.background ?? '#0F2440', ink = brand.colors?.text ?? '#FFFFFF', accent = brand.colors?.accent ?? '#F2B632';
  // In a vertical video the top and bottom are covered by the app's own buttons
  const TOP = tall ? 220 : 60, END = H - (tall ? 380 : 56), FOOT = brand.name || brand.what || brand.phone ? 104 : 0;
  const go = (from: number, to = from + 0.6) => (still ? 1 : interpolate(t, [from, to], [0, 1], ease));
  const zoom = still ? 1 : interpolate(t, [0, seconds], [1, 1.05]);

  const words = (text: string, y: number, o: {max: number; min: number; height: number; rows?: number; weight?: number; line?: number; color?: string; x?: number; width?: number; at?: number; balance?: boolean}) => {
    const line = o.line ?? 1.3, r = wrap(text, {...o, width: o.width ?? INNER, line});
    const node = r.lines.map((l, i) => {
      const p = go((o.at ?? 0) + i * 0.08);
      return <div key={i} style={{position: 'absolute', left: o.x ?? X, top: y + i * r.size * line, height: r.size * line, clipPath: p < 1 ? 'inset(-5% 0 -18% 0)' : undefined, whiteSpace: 'nowrap', fontSize: r.size, lineHeight: `${r.size * line}px`, fontWeight: o.weight ?? 500, color: o.color ?? ink}}><div style={{transform: `translateY(${(1 - p) * 125}%)`}}>{l}</div></div>;
    });
    return {node, end: y + r.height};
  };
  const title = (text: string, y: number, o: {max?: number; rows?: number; height?: number; color?: string; at?: number} = {}) => words(text, y, {max: 104, min: 52, rows: 3, height: 400, weight: 800, line: 1.12, balance: true, ...o});

  const call = brand.call ?? 'Call or text';
  const foot = () => {
    if (s.type === 'contact' || !FOOT) return null;
    const y = END - FOOT, right = brand.phone ? [call, brand.phone] : [];
    return (
      <>
        {brand.name ? words(brand.name, y, {max: 38, min: 22, height: 52, rows: 1, weight: 800, width: 520}).node : null}
        {brand.what ? words(brand.what, y + 52, {max: 34, min: 20, height: 52, rows: 1, weight: 500, width: 520}).node : null}
        <div style={{position: 'absolute', right: X, top: y, textAlign: 'right', fontSize: 36, lineHeight: '52px', fontWeight: 800}}>{right.map((r, i) => <div key={i} style={{color: accent}}>{r}</div>)}</div>
      </>
    );
  };

  const body = () => {
    const room = END - FOOT - 36;
    switch (s.type) {
      case 'before-after': {
        const head = s.title ? title(s.title, TOP, {rows: 2, height: 240, max: 88}) : null;
        const y = head ? head.end + 32 : TOP, h = (room - y - 16) / 2;
        const half = (photo: Photo, top: number, label: string, at: number) => (
          <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `inset(${top}px ${W - (W * go(at, at + 0.9))}px ${H - top - h}px 0)`}}>
            <Picture photo={photo} x={X} y={top} w={INNER} h={h} zoom={zoom} hide={bg} />
            <div style={{position: 'absolute', left: X, top, background: bg, padding: '8px 22px 12px 0', fontSize: 34, fontWeight: 800, lineHeight: 1.2}}>{label}</div>
          </div>
        );
        return <>{head?.node}{half(s.before, y, s.labels?.[0] ?? 'Before', 0.2)}{half(s.after, y + h + 16, s.labels?.[1] ?? 'After', seconds * 0.35)}</>;
      }
      case 'photo': {
        if (s.layout && s.layout !== 'top') {
          const full = s.layout === 'full', round = s.layout === 'circle', from = tall && !full ? TOP : 0;
          const a = s.title ? wrap(s.title, {max: 100, min: 48, rows: 2, height: 240, width: INNER, weight: 800, line: 1.12, balance: true}).height : 0;
          const b = s.text ? wrap(s.text, {max: 44, min: 34, rows: 2, height: 120, width: INNER}).height : 0;
          const y = room - a - b - (b ? 14 : 0), h = full ? (a + b ? y - 40 : END - FOOT - 30) : y - from - 32, d = Math.min(h - 40, 940);
          const clip = full ? undefined : round ? `circle(${(d / 2) * go(0, 0.9)}px at 50% 50%)` : `polygon(0 0, 100% 0, 100% ${100 * go(0, 0.7)}%, 0 ${78 * go(0.1, 0.9)}%)`;
          return (
            <>
              <div style={{position: 'absolute', left: 0, top: from, width: W, height: h, clipPath: clip}}><Picture photo={s.photo} x={round ? (W - d) / 2 : 0} y={round ? (h - d) / 2 : 0} w={round ? d : W} h={round ? d : h} zoom={zoom} hide={bg} /></div>
              {full ? <div style={{position: 'absolute', left: 0, top: a + b ? y - 40 : END - FOOT - 30, width: W, bottom: 0, background: bg}} /> : null}
              {s.title ? title(s.title, y, {rows: 2, height: 240, max: 100, at: 0.3}).node : null}
              {s.text ? words(s.text, y + a + 14, {max: 44, min: 34, rows: 2, height: 120, at: 0.5}).node : null}
            </>
          );
        }
        // Words are measured first, the photo takes all the space that is left
        const a = s.title ? wrap(s.title, {max: 88, min: 48, rows: 2, height: 220, width: INNER, weight: 800, line: 1.12, balance: true}).height : 0;
        const b = s.text ? wrap(s.text, {max: 44, min: 34, rows: 3, height: 180, width: INNER}).height : 0;
        const from = tall ? TOP : 0, h = room - from - a - b - (a ? 32 : 0) - (b ? 14 : 0), y = from + h + 32;
        return (
          <>
            <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `inset(${from + h * (1 - go(0, 0.9))}px 0 ${H - from - h}px 0)`}}><Picture photo={s.photo} x={0} y={from} w={W} h={h} zoom={zoom} hide={bg} /></div>
            {s.title ? title(s.title, y, {rows: 2, height: 220, max: 88, at: 0.3}).node : null}
            {s.text ? words(s.text, y + a + (a ? 14 : 0), {max: 44, min: 34, rows: 3, height: 180, at: 0.5}).node : null}
          </>
        );
      }
      case 'photos': {
        // 2: one above the other; 3: a big one and two below; 4: two by two
        const y = s.title ? title(s.title, TOP, {rows: 2, height: 220, max: 88}).end + 28 : TOP, g = 14, n = s.photos.length;
        const w2 = (INNER - g) / 2, all = room - y, h2 = (all - g) / 2, big = n === 3 ? all * 0.58 : h2, low = all - big - g;
        const at = n === 2 ? [[X, y, INNER, h2], [X, y + h2 + g, INNER, h2]]
          : n === 3 ? [[X, y, INNER, big], [X, y + big + g, w2, low], [X + w2 + g, y + big + g, w2, low]]
            : [[X, y, w2, h2], [X + w2 + g, y, w2, h2], [X, y + h2 + g, w2, h2], [X + w2 + g, y + h2 + g, w2, h2]];
        return <>{s.title ? title(s.title, TOP, {rows: 2, height: 220, max: 88}).node : null}{s.photos.map((p, i) => { const [x, top, w, h] = at[i]; return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `inset(${top}px ${W - x - w * go(0.2 + i * 0.3, 1 + i * 0.3)}px ${H - top - h}px ${x}px)`}}><Picture photo={p} x={x} y={top} w={w} h={h} zoom={zoom} hide={bg} /></div>; })}</>;
      }
      case 'poster': {
        // Every line is as wide as the slide; together they stand in the middle
        const rows = s.lines.map((l) => wrap(l, {max: 360, min: 60, rows: 1, height: 460, width: INNER, weight: 800, line: 1}).size), sum = rows.reduce((n, r) => n + r, 0);
        const k = Math.min(1, (room - TOP) / sum);
        let y = TOP + Math.max(0, (room - TOP - sum * k) / 2);
        return <>{s.lines.map((l, i) => { const at = y, size = Math.floor(rows[i] * k); y += rows[i] * k; return <div key={i}>{words(l, at, {max: size, min: size - 2, rows: 1, height: size + 1, weight: 800, line: 1, color: i === s.accent ? accent : ink, at: i * 0.15}).node}</div>; })}</>;
      }
      case 'dialog': {
        let y = s.title ? title(s.title, TOP, {rows: 2, height: 240, max: 96}).end + 44 : TOP + 60;
        const wide = 760, sizes = s.lines.map((l) => wrap(l.text, {max: 50, min: 34, rows: 4, height: 230, width: wide - 80, weight: 600, line: 1.25}));
        if (y + sizes.reduce((n, r) => n + r.height + 60 + 36, 0) - 36 > room) throw new Error('the dialog does not fit, make the lines shorter');
        return (
          <>
            {s.title ? title(s.title, TOP, {rows: 2, height: 240, max: 96}).node : null}
            {s.lines.map((l, i) => {
              const us = l.who === 'us', top = y, r = sizes[i], w = Math.min(wide, r.lines.length > 1 ? wide : 9999); y += r.height + 60 + 36;
              return <div key={i} style={{position: 'absolute', [us ? 'right' : 'left']: X, top, maxWidth: w, padding: '30px 40px', background: us ? accent : ink, color: bg, fontSize: r.size, lineHeight: 1.25, fontWeight: 600, whiteSpace: 'nowrap', opacity: go(0.3 + i * 0.9, 0.6 + i * 0.9), transform: `translateY(${(1 - go(0.3 + i * 0.9, 0.7 + i * 0.9)) * 40}px)`}}>{r.lines.map((x, j) => <div key={j}>{x}</div>)}</div>;
            })}
          </>
        );
      }
      case 'text': {
        const at = (y: number) => {
          const head = title(s.title, y, {max: 168, rows: 4, height: 600});
          return {head, text: s.text ? words(s.text, head.end + 40, {max: tall ? 74 : 68, min: 38, height: room - TOP - 60 - (head.end - y) - 40, at: 0.4}) : null};
        };
        // A tall video would leave half of the screen empty, so there the words stand in the middle
        const first = at(TOP + 60), end = (first.text ?? first.head).end, {head, text} = tall ? at(TOP + 60 + Math.max(0, (room - end) / 2 - 30)) : first;
        return <>{head.node}{text?.node}</>;
      }
      case 'list': {
        const head = title(s.title, TOP + 30), step = Math.min(230, (room - head.end - 40) / s.items.length);
        return (
          <>
            {head.node}
            {s.items.map((item, i) => {
              const y = head.end + 40 + i * step, r = wrap(item, {max: 54, min: 32, rows: 2, height: step - 30, width: INNER - 90, weight: 600, line: 1.2});
              return (
                <div key={i}>
                  <div style={{position: 'absolute', left: X, top: y, width: INNER * go(0.3 + i * 0.25), height: 3, background: accent}} />
                  <svg viewBox="0 0 60 60" style={{position: 'absolute', left: X, top: y + step / 2 - 26, width: 52, opacity: go(0.4 + i * 0.25)}}><path d="M6 32 L23 48 L55 10" fill="none" stroke={accent} strokeWidth="9" /></svg>
                  {words(item, y + (step - r.height) / 2, {max: 54, min: 32, rows: 2, height: step - 30, x: X + 90, width: INNER - 90, weight: 600, line: 1.2, at: 0.4 + i * 0.25}).node}
                </div>
              );
            })}
          </>
        );
      }
      case 'number': {
        const top = TOP + (tall ? 200 : 40), big = words(s.big, top, {max: 420, min: 140, rows: 1, height: 480, weight: 800, line: 1.1, color: accent});
        const head = s.title ? title(s.title, big.end + 10, {max: 88, at: 0.3}) : big;
        return <>{big.node}{s.title ? head.node : null}{s.text ? words(s.text, head.end + 28, {max: 52, min: 36, height: room - head.end - 28, at: 0.5}).node : null}</>;
      }
      case 'contact': {
        const head = title(s.title ?? 'Need a hand?', TOP + (tall ? 110 : 60), {max: 168, rows: 3, height: 480});
        const text = s.text ? words(s.text, head.end + 36, {max: 64, min: 36, height: Math.min(300, END - 520 - head.end - 36), at: 0.3}) : head;
        const rows = [brand.phone && `${call}\n${brand.phone}`, brand.url].filter(Boolean) as string[];
        const phone = rows.length ? words(rows.join('\n'), END - 470, {max: 78, min: 36, height: 300, rows: rows.join('\n').split('\n').length, weight: 800, line: 1.2, color: accent, at: 0.5}) : null;
        if (phone && text.end > END - 480) throw new Error('too much text above the phone number, make it shorter');
        return <>{head.node}{s.text ? text.node : null}{phone?.node}{brand.name ? words(brand.name, END - 120, {max: 46, min: 26, rows: 1, height: 62, weight: 800, at: 0.6}).node : null}{brand.what ? words(brand.what, END - 60, {max: 38, min: 24, rows: 1, height: 52, at: 0.6}).node : null}</>;
      }
    }
  };
  // The photo stays quiet under a layer of the brand color, so the words are always readable
  const backdrop = 'background' in s && s.background ? <><Picture photo={s.background} x={0} y={0} w={W} h={H} zoom={zoom} hide={bg} /><div style={{position: 'absolute', inset: 0, background: bg, opacity: 0.8}} /></> : null;
  return <div style={{position: 'absolute', inset: 0, background: bg, color: ink, fontFamily: 'Inter', letterSpacing: 0, overflow: 'hidden'}}>{backdrop}{body()}{foot()}</div>;
};
