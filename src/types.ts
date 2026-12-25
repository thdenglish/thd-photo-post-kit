export type Box = {x: number; y: number; w: number; h: number};
/** cover: areas to hide, in percent of the original photo. focus: which part stays visible, like "50% 30%". */
export type Photo = {file: string; focus?: string; cover?: Box[]; size?: [number, number]};
export type Slide =
  | {type: 'before-after'; title?: string; before: Photo; after: Photo; labels?: [string, string]}
  | {type: 'photo'; photo: Photo; layout?: 'top' | 'full' | 'diagonal' | 'circle'; title?: string; text?: string}
  | {type: 'photos'; photos: Photo[]; title?: string}
  | {type: 'poster'; lines: string[]; accent?: number; background?: Photo}
  | {type: 'dialog'; title?: string; lines: {who: 'customer' | 'us'; text: string}[]}
  | {type: 'text'; title: string; text?: string; background?: Photo}
  | {type: 'list'; title: string; items: string[]}
  | {type: 'number'; big: string; title?: string; text?: string; background?: Photo}
  | {type: 'contact'; title?: string; text?: string; background?: Photo};
export type Brand = {name?: string; what?: string; phone?: string; call?: string; url?: string; /** make.js turns a name from themes.json into these three colors */ colors?: {background?: string; text?: string; accent?: string}};
/** Music for the video: a file in the post folder. start: second to begin from. volume: 0 to 1. */
export type Music = {file: string; start?: number; volume?: number};
export type Props = {brand: Brand; slides: Slide[]; music?: Music; sounds?: boolean};
