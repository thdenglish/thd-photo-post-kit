import {useEffect, useState} from 'react';
import {AbsoluteFill, Html5Audio, CalculateMetadataFunction, Composition, Easing, Sequence, cancelRender, continueRender, delayRender, interpolate, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {fontReady} from './fit';
import swish from './sounds/swish.wav';
import tick from './sounds/tick.wav';
import {View} from './View';
import {Photo, Props, Slide} from './types';

const FPS = 30;
// Long enough to read: about three words a second, 3 to 7 seconds
const secondsOf = (s: Slide) => {
  const all = [('title' in s && s.title) || '', ('text' in s && s.text) || '', ...('items' in s ? s.items : []), ...('lines' in s ? s.lines.map((l) => (typeof l === 'string' ? l : l.text)) : [])].join(' ').split(/\s+/).length;
  return Math.min(7, Math.max(s.type === 'before-after' ? 5 : s.type === 'photos' ? 4 : s.type === 'dialog' ? 2 + s.lines.length : 3, 1 + all / 3));
};
const framesOf = (s: Slide) => Math.round(secondsOf(s) * FPS);

const measure = (p: Photo) => new Promise<Photo>((ok, fail) => {
  const img = new Image();
  img.onload = () => ok({...p, size: [img.naturalWidth, img.naturalHeight]});
  img.onerror = () => fail(new Error(`photo did not open: ${p.file}`));
  img.src = staticFile(p.file);
});
const ready = async (props: Props): Promise<Props> => ({...props, slides: await Promise.all(props.slides.map(async (s): Promise<Slide> => {
  if (s.type === 'photo') return {...s, photo: await measure(s.photo)};
  if (s.type === 'photos') return {...s, photos: await Promise.all(s.photos.map(measure))};
  if (s.type === 'before-after') return {...s, before: await measure(s.before), after: await measure(s.after)};
  if ('background' in s && s.background) return {...s, background: await measure(s.background)};
  return s;
}))});

const useFont = () => {
  const [ok, setOk] = useState(false), [wait] = useState(() => delayRender('font'));
  useEffect(() => { fontReady.then(() => { setOk(true); continueRender(wait); }).catch(cancelRender); }, [wait]);
  return ok;
};
const Slides: React.FC<Props> = ({slides, brand}) => {
  const i = useCurrentFrame();
  return useFont() ? <View slide={slides[i]} brand={brand} height={1350} t={Infinity} seconds={1} /> : null;
};
const Moving: React.FC<{slide: Slide; brand: Props['brand']; first: boolean}> = ({slide, brand, first}) => {
  const f = useCurrentFrame(), up = first ? 0 : interpolate(f, [0, 14], [1920, 0], {extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)});
  return <AbsoluteFill style={{transform: `translateY(${up}px)`}}><View slide={slide} brand={brand} height={1920} t={first ? f / FPS + 0.35 : f / FPS} seconds={secondsOf(slide)} /></AbsoluteFill>;
};
const Video: React.FC<Props> = ({slides, brand, music, sounds}) => {
  const ok = useFont(), end = useVideoConfig().durationInFrames;
  if (!ok) return null;
  let at = 0;
  const sound = music ? <Html5Audio src={staticFile(music.file)} trimBefore={Math.round((music.start ?? 0) * FPS)} volume={(f) => (music.volume ?? 0.6) * interpolate(f, [0, 8, end - 45, end - 2], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /> : null;
  const cue = (src: string, from: number, volume: number) => <Sequence key={`${src}${from}`} from={from} durationInFrames={30} layout="none"><Html5Audio src={src} volume={volume} /></Sequence>;
  let start = 0;
  const cues = sounds ? slides.flatMap((s, i) => {
    const from = start; start += framesOf(s);
    return [...(i ? [cue(swish, from, 0.7)] : []), ...(s.type === 'list' ? s.items.map((_, j) => cue(tick, from + Math.round((0.4 + j * 0.25) * FPS), 0.8)) : [])];
  }) : null;
  return <AbsoluteFill>{sound}{cues}{slides.map((s, i) => { const from = at, n = framesOf(s); at += n; return <Sequence key={i} from={from} durationInFrames={n + (i < slides.length - 1 ? 14 : 0)}><Moving slide={s} brand={brand} first={i === 0} /></Sequence>; })}</AbsoluteFill>;
};

const slidesMeta: CalculateMetadataFunction<Props> = async ({props}) => ({durationInFrames: props.slides.length, props: await ready(props)});
const videoMeta: CalculateMetadataFunction<Props> = async ({props}) => ({durationInFrames: props.slides.reduce((n, s) => n + framesOf(s), 0), props: await ready(props)});
const empty: Props = {brand: {name: 'Your Company'}, slides: [{type: 'text', title: 'Run npm run post'}]};
registerRoot(() => (
  <>
    <Composition id="Slides" component={Slides} width={1080} height={1350} fps={1} durationInFrames={1} defaultProps={empty} calculateMetadata={slidesMeta} />
    <Composition id="Video" component={Video} width={1080} height={1920} fps={FPS} durationInFrames={30} defaultProps={empty} calculateMetadata={videoMeta} />
  </>
));
