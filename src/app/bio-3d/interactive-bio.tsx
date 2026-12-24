"use client";

import { ArrowDown, ArrowUpRight, Check, Copy, AudioLines, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { swipe } from "./swipe";
import { soundtrack } from "./audio";
import { chapterAt, chapters, photoAt, photos, projectAt, stops } from "./timeline";
import { currentBio, defaultMediaKit, type BioData } from "../bio-data";
import published from "../published-bio.json";
import { readPage } from "../site-data";
import Image from "../site-image";
import { sitePath } from "../site-path";

const external = { target: "_blank", rel: "noopener noreferrer" };


// Borrow the set's combining marks without changing the selectable words.
const ornaments = ["͉ͮ","̬ͫ","̩̔","͈͐ͮ","̥ͥ","͕ͫ","̟","͙ͬ","̗ͥ","̫ͫ","͎͂","̠͓ͦ","̲͊"];
function MarkedTitle({text}:{text:string}){
  return text.split(/(\s+)/).map((word,i)=>{
    if(!word.trim())return word;
    const letters=Array.from(word,(letter,j)=>{
      if(!/[a-z]/i.test(letter)||(i+j)%3===1)return letter;
      const marks=ornaments[(i*3+j)%ornaments.length];
      return <span key={j} className="xx-glyph" data-marks={"\u200b"+marks}>{letter}</span>;
    });
    return <span className="xx-word" key={i}>{letters}</span>;
  });
}

function TitleTexture() {
  return <svg style={{position:"absolute",pointerEvents:"none"}} aria-hidden="true" width="0" height="0">
    <defs><filter id="xx-ink" x="-10%" y="-35%" width="120%" height="170%" colorInterpolationFilters="sRGB">
      <feMorphology in="SourceGraphic" operator="dilate" radius=".65" result="spread" />
      <feTurbulence type="fractalNoise" baseFrequency=".18 .38" numOctaves="2" seed="12" result="grain" />
      <feDisplacementMap in="spread" in2="grain" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="blots" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 12 -6" result="speckles" />
      <feComposite in="blots" in2="speckles" operator="in" result="extraInk" />
      <feMerge><feMergeNode in="extraInk" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="xx-water" x="-20%" y="-40%" width="140%" height="180%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".016 .044" numOctaves="2" seed="5" result="water">
        <animate attributeName="baseFrequency" values=".016 .044;.021 .055;.016 .044" dur="13s" repeatCount="indefinite" />
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="water" scale="3" xChannelSelector="R" yChannelSelector="G">
        <animate attributeName="scale" values="2;4;2" dur="10s" repeatCount="indefinite" />
      </feDisplacementMap>
    </filter></defs>
  </svg>;
}

function CopyEmail({email}:{email:string}){
  const [status,setStatus]=useState<"idle"|"copied"|"manual">("idle");
  const timer=useRef<number|undefined>(undefined);
  useEffect(()=>()=>window.clearTimeout(timer.current),[]);
  async function copy(){
    try{
      await navigator.clipboard.writeText(email);
      setStatus("copied");
      window.clearTimeout(timer.current);
      timer.current=window.setTimeout(()=>setStatus("idle"),2300);
    }catch{
      setStatus("manual");
    }
  }
  if(status==="manual")return <label className="xx-mail">Selecione para copiar
    <input readOnly value={email} onFocus={e=>e.target.select()} />
  </label>;
  return <button type="button" className="xx-mail" onClick={copy} aria-live="polite" title="Copiar e-mail">
    {status==="copied"?<>E-mail copiado <Check /></>:<>{email} <Copy /></>}
  </button>;
}

export function InteractiveBio() {
  const [bio, setBio] = useState(() => currentBio(published as BioData));
  const [active, setActive] = useState(0);
  const [gallery,setGallery] = useState<"Fotos"|"Vídeos"|null>(null);
  const [work, setWork] = useState(-1);
  const [area, setArea] = useState(-1);
  const [loaded, setLoaded] = useState(0);
  const [flat, setFlat] = useState(false);
  const [sound, setSound] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const audio = useRef<ReturnType<typeof soundtrack> | null>(null);
  const playhead = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLElement>(null);
  const release = bio.releases[0];
  const clip = bio.mediaKit?.video || "/sites/bio/palco.mp4";
  const cover = release?.image || "/sites/bio/cover-funk-x-tech-clear.png";

  useEffect(() => {
    const abort = new AbortController();
    void readPage<BioData>("bio", abort.signal).then(({ content }) => {
      if (content && !abort.signal.aborted) setBio(currentBio(content));
    }).catch(() => {});
    return () => abort.abort();
  }, []);

  useEffect(() => {
    const element = canvas.current;
    const page = root.current;
    if (!element || !page) return;
    let cancelled = false;
    let scene: ReturnType<typeof import("./stage").mountStage> | undefined;
    let lastChapter = -2;
    let lastWork = -2;
    let lastArea = -2;
    function update(step: number, dt: number) {
      playhead.current = step;
      audio.current?.update(step, dt);
      const chapter = chapterAt(step);
      const slide = photoAt(step);
      const area = projectAt(step);
      if (chapter !== lastChapter) setActive(lastChapter = chapter);
      if (slide !== lastWork) setWork(lastWork = slide);
      if (area !== lastArea) setArea(lastArea = area);
    }
    const anchors = Array.from(page.querySelectorAll<HTMLElement>(".xx-anchors [id]"));
    const meter=page.querySelector<HTMLElement>(".xx-meter");
    let offsets = [0,...anchors.map(node => node.offsetTop)];
    function measure() {
      offsets = [0,...anchors.map(node => node.offsetTop)];
      scroll();
    }
    function scroll() {
      if (!page) return;
      const y = Math.max(0,window.scrollY);
      const next = offsets.findIndex(stop => stop>y);
      const index = next<0 ? stops.length : next;
      const from = stops[index-2]?.at ?? 0;
      const span = offsets[index]-offsets[index-1];
      const step = from+(stops[index-1].at-from)*Math.min(1,(y-offsets[index-1])/Math.max(1,span));
      meter?.style.setProperty("--progress", String(Math.min(1,y/offsets[stops.length])));
      if (scene) scene.seek(step);
      else update(step, .1);
    }
    const disposeSwipe=swipe(page,()=>offsets);
    const blockZoom = (event: Event) => event.preventDefault();
    document.addEventListener("gesturestart",blockZoom,{passive:false});
    const timeout = window.setTimeout(() => setLoaded(100), 12000);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", measure);
    void import("./stage").then(({ mountStage }) => {
      if (cancelled) return;
      setFlat(false);
      element.hidden = false;
      scene = mountStage(element, sitePath(cover), sitePath(clip), update, value => {
        if (!cancelled) setLoaded(last => Math.max(last, value));
      });
      scroll();
    }).catch(() => {
      if (cancelled) return;
      setFlat(true);
      element.hidden = true;
      setLoaded(100);
      scroll();
    });
    return () => {
      disposeSwipe?.();
      document.removeEventListener("gesturestart",blockZoom);
      clearTimeout(timeout);
      cancelled = true;
      scene?.dispose();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", measure);
    };
  }, [cover,clip]);

  async function toggle(value: boolean) {
    setAudioError(false);
    setSound(value);
    if (!value && !audio.current) return;
    try {
      audio.current ??= soundtrack();
      await audio.current.set(value, playhead.current);
    } catch {
      audio.current?.dispose();
      audio.current = null;
      setSound(false);
      setAudioError(true);
    }
  }

  useEffect(() => () => {
    audio.current?.dispose();
    audio.current = null;
  }, []);

  const contact = bio.whatsapp || (bio.email && `mailto:${bio.email}`);
  const kit = sitePath("/bio/completa/")+"#media-kit";
  const title = release?.title || "Funk x Tech Remaster";
  const poster = "/sites/bio/motion-poster.webp";
  const project = [
    ["Drag: A Arte da Resistência","Ao longo de toda a série documental da CARAS Brasil, a câmera acompanha Xandrielly e a Haus of Xandon. A trajetória da família drag se entrelaça com as histórias de Pabllo Vittar, Gloria Groove, Aretuza Lovi, Lorelay Fox e Lia Clark.","Ver episódio na CARAS"],
    ["Falas de Orgulho","Na Parada de São Paulo de 2024, Xandrielly participou de Falas de Orgulho, ação da Globo que levou às ruas histórias da comunidade LGBTQIA+.","Conhecer o projeto"],
    ["Capslock e Katwalk","Em São Paulo, Xandrielly venceu a sexta edição do Caps Drag Show, da Carlos Capslock, em 2023. Na Katwalk, conquistou o título de The Best Drag.","Ler sobre o Caps Drag Show"],
  ][area];
  const projectLink = defaultMediaKit.press[[0,2,1][area]]?.url;
  const fallback = flat && active >= 0 ? [
    poster, "/sites/bio/press/photo-4.jpg", "/sites/bio/press/photo-3.jpg",
    "/sites/bio/press/photo-5.jpg", cover, work===photos.length ? cover : `/sites/bio/press/photo-${photos[Math.max(0,work)] ?? 1}.jpg`,
    poster,
  ][active] : poster;
  const copy = [
    [bio.name, "Drag queen, DJ, performer e apresentadora baseada em São Paulo. Do funk brasileiro ao techno, Xandrielly leva a fantasia queer da pista ao palco."],
    ["O corpo em disputa", "Xandrielly Xandon cria personagens que se apropriam dos símbolos usados para condenar corpos LGBTQIA+. O que já foi estigma vira figurino, gesto e provocação política. Na cabine, a mother da Haus of Xandon cruza o tamborzão do funk brasileiro com o pulso do techno."],
    project ?? ["De Aracaju a São Paulo", "A série Drag: A Arte da Resistência, da CARAS Brasil, acompanha Xandrielly e a Haus of Xandon. Hoje em São Paulo, a artista já se apresentou na Blue Space. Foi em Aracaju, nos shows de Danny Cowlt e Stripperella Über, que descobriu a arte drag."],
    ["Das redes ao palco", "Desde as primeiras montações em 2018, Xandrielly já levou suas personagens ao Realness Festival, ao Baile da Sasha e à Minhoqueens. Seus shows passaram por São Paulo, Rio de Janeiro, Vitória, Palmas e Florianópolis."],
    [title, "Xandrielly mistura funk brasileiro e techno em um set que vai de MC Carol, Irmãs de Pau e Lia Clark ao pop de Charli XCX e Britney Spears."],
    ["Outras peles", "Nas montações de Xandrielly, a diva pop e a criatura de filme de terror cabem no mesmo corpo."],
    ["Vamos criar uma experiência?", "DJ sets, performances drag e apresentação de eventos."],
  ];

  return <main className="xx-bio" ref={root} id="inicio">
    <TitleTexture />
    <div className="xx-anchors" aria-hidden="true">
      {stops.map(stop => <div key={stop.id} style={{ paddingTop: `${stop.length}svh` }}><div id={stop.id} /></div>)}
    </div>
    <div className="xx-screen" aria-busy={loaded<100} data-flight={active === -1} data-wall={active===5 && work>=0}>
      {flat && <Image className="xx-fallback" alt="" src={fallback} fill priority />}
      <canvas aria-hidden="true" ref={canvas} />
      <header>
        <button type="button" aria-label={sound ? "Desativar som" : "Ativar som"} aria-pressed={sound} onClick={() => toggle(!sound)}>
          {sound ? <AudioLines /> : <VolumeX />} {active!==-1 && <>Som <span>{audioError ? "indisponível" : sound ? "on" : "off"}</span></>}
        </button>
      </header>
      <nav aria-label="Capítulos">
        {chapters.map((label, index) => <a key={label} href={`#capitulo-${index + 1}`}
          aria-label={label} aria-current={active === index + 1 ? "step" : undefined}><span>0{index + 1}</span>{label}</a>)}
      </nav>
      <div className="xx-meter" aria-hidden="true"><i /></div>
      {active === 3 && !flat && <div className="xx-tags" aria-hidden="true"><span>Drag</span><span>Performance</span><span>Host</span></div>}
      {active >= 0 && !(active === 5 && work >= 0) && <section className="xx-copy" key={active+"-"+area} data-chapter={active} aria-live="polite">
        {active > 0 && <div className="xx-eyebrow"><span>0{active}</span>{chapters[active - 1]}{area>=0 && " · Projeto 0"+(area+1)+" / 03"}</div>}
        <h1 aria-label={active===4 && release?.id==="funk-x-tech" ? "Funk x Tech Remaster" : copy[active][0]}>
          {active===4 ? title : <MarkedTitle text={copy[active][0]} />}
        </h1>
        {active === 6 ? <>
          <p>{copy[active][1]}</p>
          {bio.email && <CopyEmail email={bio.email} />}
          <div className="xx-socials">{bio.socials.filter(({ url }) => url && url !== bio.whatsapp).map(({ label, url }) =>
            <a key={label} href={url} {...external}>{label} <ArrowUpRight /></a>)}</div>
        </> : <p>{copy[active][1]}</p>}
        {project && projectLink && <a className="xx-listen" href={projectLink} {...external}>{project[2]} <ArrowUpRight /></a>}
        {active === 4 && release?.href && <a className="xx-listen" href={sitePath(release.href)} {...external}>{release.linkText || "Ouvir set"} <ArrowUpRight /></a>}
      </section>}
      {active>=0 && <div className="xx-tools">
        <button onClick={()=>setGallery(active===3?"Vídeos":"Fotos")}>Fotos e vídeos</button>
        <a href={sitePath("/sites/bio/documents/xandrielly-bio.pdf")} download>Bio PDF ↓</a>
      </div>}
      {gallery && <MediaViewer initial={gallery} close={()=>setGallery(null)} />}
      <footer>
        <a href={active === chapters.length ? "#inicio" : active === 2 && area<2 ? "#projeto-"+(area+2) : active===5 ? work>=0 ? "#casca" : "#foto-1" : active<0 ? "#capitulo-6" : `#capitulo-${active + 1}`} aria-label={active === chapters.length ? "Voltar ao início" : "Próximo capítulo"}><ArrowDown /></a>
        {contact && <a href={contact} {...external}>{bio.whatsapp && <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M12 1a11 11 0 0 0-9.6 16.4L1 23l5.8-1.5A11 11 0 1 0 12 1Zm0 2a9 9 0 1 1-4.7 16.7l-3.5.9.9-3.5A9 9 0 0 1 12 3Zm-4 4q1-.5 1.5.5l1 2.3q.2.5-1 1.6 1.2 2.5 3.8 3.4l1.3-1.5 3 1.4q.5.3 0 1.5c-1.4 3.6-7.6.2-9.8-3C6 10.9 5.9 8.3 8 7Z"/></svg>} Contratar <ArrowUpRight /></a>}
        <a href={kit}>Media kit <ArrowUpRight /></a>
      </footer>
    </div>
  </main>;
}

const films = [
  ["No tanque","motion-tech-funk.mp4","motion-poster.webp"],
  ["Na cabine","ceu-dj.mp4","cover-funk-x-tech.png"],
  ["Metamorfose","dreamina-background.mp4","dreamina-poster.webp"],
];

function MediaViewer({initial,close}:{initial:"Fotos"|"Vídeos";close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const start=useRef(0);
  const [tab,setTab]=useState(initial);
  const [index,setIndex]=useState(0);
  const video=tab==="Vídeos";
  const count=video?films.length:photos.length;
  const step=(n:number)=>setIndex(i=>(i+n+count)%count);
  useEffect(()=>{dialog.current?.showModal();},[]);
  return <dialog className="xx-viewer" ref={dialog} aria-label="Fotos e vídeos" onClose={close}
    onKeyDown={e=>{
      if(e.key==="ArrowLeft")step(-1);
      if(e.key==="ArrowRight")step(1);
    }}>
    <div>{(["Fotos","Vídeos"] as const).map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);setIndex(0)}}>{t}</button>)}
      <button onClick={close} aria-label="Fechar galeria">✕</button></div>
    <figure onTouchStart={e=>{start.current=e.touches[0].clientX}} onTouchEnd={e=>{
      const dx=start.current-e.changedTouches[0].clientX;
      if(Math.abs(dx)>42)step(Math.sign(dx));
    }}>
      {video?<video key={index} controls muted playsInline preload="metadata" aria-label={films[index][0]}
        poster={sitePath("/sites/bio/"+films[index][2])} src={sitePath("/sites/bio/"+films[index][1])} />:
        <Image fill unoptimized alt={"Xandrielly Xandon, retrato "+(index+1)} src={"/sites/bio/press/photo-"+photos[index]+".jpg"} />}
    </figure>
    <div><button aria-label="Anterior" onClick={()=>step(-1)}>←</button>
      <span aria-live="polite">{video?films[index][0]+" · ":""}{index+1} / {count}</span>
      <button aria-label="Próximo" onClick={()=>step(1)}>→</button></div>
  </dialog>;
}
