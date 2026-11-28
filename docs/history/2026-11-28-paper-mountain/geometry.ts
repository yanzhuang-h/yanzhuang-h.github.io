export type Box = {x: number; y: number; w: number; h: number};
export const FORMAT = {width: 1080, height: 1920, fps: 30, frames: 1500} as const;
export const geometry = {
  original: {width: 3840, height: 2160},
  old: {image: {width: 1440, height: 900}, mountain: {x: 0, y: 0, w: 1440, h: 900}, focus: [0.5, 0.5] as const},
  new: {image: {width: 1440, height: 900}, mountain: {x: 783, y: 206, w: 454, h: 216}, focus: [0.5, 0.66] as const},
  finalPage: {left: 36, top: 614, scale: 0.7},
  paper: '#F7F6F2', pagePaper: '#f7f5ee',
  gradient: 'linear-gradient(to bottom, transparent, #000 55%)', saturation: 0.58,
};
export const oldAspect = geometry.old.mountain.w / geometry.old.mountain.h;
export const newAspect = geometry.new.mountain.w / geometry.new.mountain.h;
export function onFinalPage(b: Box): Box {
  const {left, top, scale} = geometry.finalPage;
  return {x: left + b.x*scale, y: top + b.y*scale, w: b.w*scale, h: b.h*scale};
}
export function coverArt(w: number, h: number, focus: readonly [number, number]) {
  const original = geometry.original;
  const s = Math.max(w/original.width, h/original.height);
  return {w: original.width*s, h: original.height*s, x: (w-original.width*s)*focus[0], y: (h-original.height*s)*focus[1]};
}

/** Convert a crop measured on the old screenshot into source-image pixels. */
export function oldBannerCrop(): Box {
  const frame=geometry.old.image, crop=geometry.old.mountain;
  const fit=coverArt(frame.width,frame.height,geometry.old.focus);
  const scale=fit.w/geometry.original.width;
  return {x:(crop.x-fit.x)/scale,y:(crop.y-fit.y)/scale,w:crop.w/scale,h:crop.h/scale};
}
