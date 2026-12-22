import * as THREE from "three";

const paths=[
 "M0 -90V90M-44 -55L0 -12L44 -55M-38 50L0 8L38 50M-24 -40L0 -76L24 -40",
 "M-32 -72L32 68M32 -72L-32 68M0 -85V-18M-51 -12L0 48L51 -12M0 48V88",
 "M0 87V-86M-51 -10L0 -67L51 -10L0 42ZM-22 26L0 67L22 26M-49 -45L0 -3L49 -45",
 "M-37 -74L0 -29L37 -74L0 83ZM-58 17L0 -54L58 17M-34 32H34",
 "M0 -87L43 0L0 87L-43 0ZM0 -62V62M-53 -40L0 14L53 -40M-19 44H19",
 "M0 -84V83M-38 -50L30 15L0 53L-30 15L38 -50M-45 50L0 -16L45 50",
 "M-40 -80L24 39L0 83L-24 39L40 -80M-50 13L0 -53L50 13M0 -85V20",
 "M0 -90V85M-38 19L0 -37L38 19L0 56ZM-47 -48L0 -4L47 -48M-29 -69L0 -48L29 -69"
];
export function inscription(i:number,tarot=false){
 const canvas=document.createElement("canvas");
 canvas.width=tarot?512:256;canvas.height=tarot?800:256;
 const c=canvas.getContext("2d")!;
 if(tarot){
   c.fillStyle="#050b24";c.fillRect(0,0,512,800);
   c.strokeStyle="#91dafa";c.lineWidth=2;
   for(const d of [14,23,38]) c.strokeRect(d,d,512-2*d,800-2*d);
   c.translate(256,400);
   for(const s of [-1,1]){
     c.save();c.scale(1,s);
     c.stroke(new Path2D("M-218 175Q0 262 0 362Q0 262 218 175M-218 320L-174 362L-218 274M218 320L174 362L218 274"));
     c.restore();
   }
   for(let n=0;n<64;n++){
     c.rotate(Math.PI/32);c.beginPath();c.moveTo(0,135);c.lineTo(0,n%8?164:211);c.stroke();
   }
   for(const r of [121,131,180]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
   c.fillStyle="#cbfaff";c.textAlign="center";c.font="32px Georgia";
   c.fillText(["I","II","III","IV","V","VI","VII","VIII"][i],0,-300);
   c.fillText("✧  X  ✧",0,315);
 }else c.translate(128,128);
 c.shadowColor="#086aff";c.lineJoin="miter";
 for(const [width,blur,color] of [[11,26,"#084cff"],[6,12,"#3fbcff"],[2.8,3,"#eaffff"]] as const){
   c.lineWidth=width;c.shadowBlur=blur;c.strokeStyle=color;c.stroke(new Path2D(paths[i%8]));
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}
