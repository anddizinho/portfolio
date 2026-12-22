// An anchor can be a camera stop without becoming a menu entry.
export const photos = [6,2,4,7,3,5];
export const photoTime = (index: number) => 5.24 + index*.09;
export const projects = [2.16,2.32,2.48];
export const chapters = ["A artista","Origem","Performance","DJ set","Fotos","Contato"];
export const stops = [
  {id:"capitulo-1",at:1,length:150},
  {id:"capitulo-2",at:2,length:165},
  ...projects.map((at,i)=>({id:"projeto-"+(i+1),at,length:104})),
  {id:"capitulo-3",at:3,length:160},
  {id:"capitulo-4",at:4,length:242},
  {id:"capitulo-5",at:5.145,length:188},
  {id:"cartas",at:5.18,length:6},
  ...photos.map((_,i)=>({id:"foto-"+(i+1),at:photoTime(i),length:13})),
  {id:"filme",at:photoTime(photos.length),length:13},
  {id:"casca",at:6,length:92},
  {id:"capitulo-6",at:7,length:206},
];
export function projectAt(step: number) {
  return step<2.08 || step>=2.615 ? -1 : step<2.24 ? 0 : step<2.4 ? 1 : 2;
}
export function photoAt(step: number) {
  return step<4.81 || step>5.865 ? -1 : Math.max(0,Math.min(photos.length,Math.round((step-photoTime(0))/.09)));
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
  if (step>=4.81 && step<5.2) return 5.18;
  if (photo>=0) return photoTime(photo);
  if (step>=5.865) return step>=6.89 ? 7 : 6;
  return step>=4.52 ? 4.75 : Math.min(4,Math.round(step));
}
