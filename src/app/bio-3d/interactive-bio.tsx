"use client";

import { ArrowDown, ArrowUpRight, AudioLines, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { soundtrack } from "./audio";
import { chapterAt, chapters, photoAt, photos, projectAt, stops } from "./timeline";
import { currentBio, defaultBio, defaultMediaKit, type BioData } from "../bio-data";
import published from "../published-bio.json";
import { readPage } from "../site-data";
import Image from "../site-image";
import { sitePath } from "../site-path";

const external = { target: "_blank", rel: "noopener noreferrer" };


export function InteractiveBio() {
  const [bio, setBio] = useState(() => currentBio(published as BioData));
  const [active, setActive] = useState(0);
  const [work, setWork] = useState(-1);
  const [area, setArea] = useState(-1);
  const [loaded, setLoaded] = useState(0);
  const [entered, setEntered] = useState(false);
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
    let lastChapter = -1;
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
      page.style.setProperty("--progress", String(Math.min(1,y/offsets[stops.length])));
      if (scene) scene.seek(step);
      else update(step, .1);
      if (element?.parentElement?.inert && (step > .02 || window.location.hash.startsWith("#capitulo-"))) setEntered(true);
    }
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
      clearTimeout(timeout);
      cancelled = true;
      scene?.dispose();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", measure);
    };
  }, [cover,clip]);

  async function toggle(value: boolean) {
    setEntered(true);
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
  const kit = bio.mediaKitUrl || defaultBio.mediaKitUrl;
  const title = release?.id === "funk-x-tech" ? "Funk x Tech Remaster" : release?.title;
  const poster = "/sites/bio/motion-poster.webp";
  const project = [
    ["Drag: A Arte da Resistência","Em 2019, participei do segundo episódio da série da CARAS Brasil sobre fazer drag no Brasil.","Assistir ao episódio"],
    ["Caps Drag Show","Fui uma das quatro artistas selecionadas para a sexta edição do concurso do Carlos Capslock, em 2023.","Ler na Revista Fórum"],
    ["Falas de Orgulho","Na Parada de São Paulo de 2024, participei da ação da Globo que levou histórias LGBTQIA+ às ruas.","Conhecer o projeto"],
  ][area];
  const projectLink = defaultMediaKit.press[area]?.url;
  const fallback = flat && active >= 0 ? [
    poster, "/sites/bio/press/photo-4.jpg", "/sites/bio/press/photo-1.jpg",
    "/sites/bio/press/photo-5.jpg", cover, `/sites/bio/press/photo-${photos[Math.max(0,work)] ?? 1}.jpg`,
    poster,
  ][active] : poster;
  const copy = [
    [bio.name, "Drag queen, DJ, performer e apresentadora."],
    ["Eu sou Xandrielly", "Na cabine, misturo funk brasileiro e música eletrônica. No palco, dou corpo a essa mistura com maquiagem, figurino e movimento. Sou também mother da Haus of Xandon, onde compartilho a experiência de criar em drag."],
    project ?? ["De Aracaju a São Paulo", "Sou de Aracaju, Sergipe, e hoje vivo em São Paulo. Em 2018, levei minha drag à Pós-Parada LGBT+ da Anhembi Morumbi. Desde então, minha trajetória passou pelo palco, pelo documentário e pela TV."],
    ["Na pele, no palco", "Uma apresentação começa bem antes de eu subir no palco. Escolho a música, desenho o rosto e penso em como cada peça do figurino vai se mover comigo. Também apresento festas e eventos."],
    [title || "DJ set", "Em 23 minutos, misturo o tamborzão do funk com a batida eletrônica. É o set que você ouve aqui."],
    ["Outras peles", "Entre o camarim, o estúdio e a pista, cada montação revela uma outra Xandrielly."],
    ["Vamos criar juntas?", "DJ sets, performances drag e apresentação de eventos."],
  ];

  return <main className="xx-bio" ref={root} id="inicio">
    <div className="xx-anchors" aria-hidden="true">
      {stops.map(stop => <div key={stop.id} style={{ paddingTop: `${stop.length}svh` }}><div id={stop.id} /></div>)}
    </div>
    {!entered && <div className="xx-gate">
      {loaded < 100 ? <div className="xx-loading" role="progressbar" aria-label="Carregando cena" aria-valuenow={loaded}>
        <i style={{ transform: `scaleX(${loaded / 100})` }} />
        <span>Carregando</span><span>{String(loaded).padStart(3, "0")}</span>
      </div> : <div className="xx-choice">
        <AudioLines aria-hidden="true" />
        <p>Para ouvir cada detalhe, use fones de ouvido.</p>
        <div>
          <button onClick={() => toggle(true)}>Entrar com som</button>
          <button onClick={() => toggle(false)}>Entrar sem som</button>
        </div>
      </div>}
    </div>}
    <div className="xx-screen" inert={!entered} data-flight={active === -1}>
      <Image className="xx-fallback" alt="" src={fallback} fill priority />
      <canvas aria-hidden="true" ref={canvas} />
      <header>
        <button type="button" aria-pressed={sound} onClick={() => toggle(!sound)}>
          {sound ? <AudioLines /> : <VolumeX />} Som <span>{audioError ? "indisponível" : sound ? "on" : "off"}</span>
        </button>
      </header>
      <nav aria-label="Capítulos">
        {chapters.map((label, index) => <a key={label} href={`#capitulo-${index + 1}`}
          aria-current={active === index + 1 ? "step" : undefined}><span>0{index + 1}</span>{label}</a>)}
      </nav>
      <div className="xx-meter" aria-hidden="true"><i /></div>
      {active === 3 && !flat && <div className="xx-tags" aria-hidden="true"><span>Drag</span><span>Performance</span><span>Host</span></div>}
      {active === 5 && work >= 0 ? <div className="xx-photo-nav">
        <a href={work ? "#foto-"+work : "#cartas"} aria-label="Anterior">←</a>
        <span aria-live="polite">{work===7 ? "Vídeo" : "Foto 0"+(work+1)+" / 07"}</span>
        <a href={work===7 ? "#casca" : work===6 ? "#filme" : "#foto-"+(work+2)} aria-label="Seguinte">→</a>
      </div> : active >= 0 && <section className="xx-copy" key={active+"-"+area} data-chapter={active} aria-live="polite">
        {active > 0 && <div className="xx-eyebrow"><span>0{active}</span>{chapters[active - 1]}{area>=0 && " · Projeto 0"+(area+1)+" / 03"}</div>}
        <h1>{copy[active][0]}</h1>
        {active === 6 ? <>
          <p>{copy[active][1]}</p>
          {bio.email && <a className="xx-mail" href={`mailto:${bio.email}`}>{bio.email} <ArrowUpRight /></a>}
          <div className="xx-socials">{bio.socials.filter(({ url }) => url && url !== bio.whatsapp).map(({ label, url }) =>
            <a key={label} href={url} {...external}>{label} <ArrowUpRight /></a>)}</div>
        </> : <p>{copy[active][1]}</p>}
        {project && projectLink && <a className="xx-listen" href={projectLink} {...external}>{project[2]} <ArrowUpRight /></a>}
        {active === 4 && release?.href && <a className="xx-listen" href={sitePath(release.href)} {...external}>{release.linkText || "Ouvir set"} <ArrowUpRight /></a>}
        {(active === 3 || active === 5) && kit && <a className="xx-listen" href={sitePath(kit)} {...external}>Media kit <ArrowUpRight /></a>}
      </section>}
      <footer>
        <a href={active === chapters.length ? "#inicio" : active === 2 && area<2 ? "#projeto-"+(area+2) : active===5 ? "#foto-1" : active<0 ? "#capitulo-6" : `#capitulo-${active + 1}`} aria-label={active === chapters.length ? "Voltar ao início" : "Próximo capítulo"}><ArrowDown /></a>
        {contact && <a href={contact} {...external}>Contratar <ArrowUpRight /></a>}
        <a href={sitePath("/bio/completa/")}>Bio completa <ArrowUpRight /></a>
      </footer>
    </div>
  </main>;
}
