// An anchor can be a camera stop without becoming a menu entry.
export const photos = [6,2,4,7,3,5,1];
export const photoTime = (index: number) => 5.24 + index*.08;
export const projects = [2.16,2.32,2.48];
export const chapters = ["A artista","Origem","Performance","DJ set","Fotos","Contato"];
export const stops = [
  {id:"capitulo-1",at:1,length:150},
  {id:"capitulo-2",at:2,length:165},
  ...projects.map((at,i)=>({id:"projeto-"+(i+1),at,length:104})),
  {id:"capitulo-3",at:3,length:160},
  {id:"capitulo-4",at:4,length:190},
  {id:"capitulo-5",at:5,length:170},
  {id:"cartas",at:5.15,length:70},
  ...photos.map((_,i)=>({id:"foto-"+(i+1),at:photoTime(i),length:84})),
  {id:"filme",at:photoTime(7),length:84},
  {id:"casca",at:6,length:150},
  {id:"capitulo-6",at:7,length:340},
];
export function projectAt(step: number) {
  return step<2.08 || step>=2.615 ? -1 : step<2.24 ? 0 : step<2.4 ? 1 : 2;
}
export function photoAt(step: number) {
  return step<5.20 || step>5.865 ? -1 : Math.min(7,Math.round((step-5.24)/.08));
}
export function chapterAt(step: number) {
  if (step>=6.89) return 6;
  if (step>5.865) return -1;
  if (step>=4.52) return 5;
  if (step>=2.615) return Math.min(4,Math.round(step));
  return Math.min(2,Math.round(step));
}
export function stillFrame(step: number) {
  const area=projectAt(step), photo=photoAt(step);
  if (area>=0) return projects[area];
  if (photo>=0) return photoTime(photo);
  if (step>=5.865) return step>=6.89 ? 7 : 6;
  return step>=4.52 ? 5.15 : Math.min(4,Math.round(step));
}
