"use client";

import Image from "../site-image";
import { sitePath } from "../site-path";
import { readPage } from "../site-data";
import published from "../published-bio.json";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { currentBio, defaultMediaKit, type BioData, type BioRelease, type BioMediaKit } from "../bio-data";
import "./bio.css";
import { VideoPlayer } from "../video-player";

const external = { target: "_blank", rel: "noopener noreferrer" };
const socialIcons: Record<string, string> = {
  Instagram: "instagram", YouTube: "youtube", TikTok: "tiktok",
  "X / Twitter": "twitter", Twitter: "twitter", X: "twitter", SoundCloud: "soundcloud", WhatsApp: "whatsapp",
};

function InkTexture() {
  return <svg className="bio-filters" aria-hidden="true" width="0" height="0">
    <defs><filter id="bio-dirty-ink" x="-10%" y="-35%" width="120%" height="170%" colorInterpolationFilters="sRGB">
      <feMorphology in="SourceGraphic" operator="dilate" radius=".65" result="spread" />
      <feTurbulence type="fractalNoise" baseFrequency=".18 .38" numOctaves="2" seed="12" result="grain" />
      <feDisplacementMap in="spread" in2="grain" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="blots" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 12 -6" result="speckles" />
      <feComposite in="blots" in2="speckles" operator="in" result="extraInk" />
      <feMerge><feMergeNode in="extraInk" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="bio-frame-rough" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".12 .28" numOctaves="3" seed="27" result="grain" />
      <feDisplacementMap in="SourceGraphic" in2="grain" scale="9" result="rough" />
      <feMorphology in="rough" operator="dilate" radius=".7" />
    </filter>
    <filter id="bio-frame-soft" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".07 .22" numOctaves="2" seed="41" result="grain" />
      <feDisplacementMap in="SourceGraphic" in2="grain" scale="6" />
    </filter>
    <filter id="bio-water" x="-20%" y="-40%" width="140%" height="180%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".02 .07" numOctaves="2" seed="5" result="water">
        <animate attributeName="baseFrequency" values=".02 .07;.028 .085;.02 .07" dur="9s" repeatCount="indefinite" />
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="water" scale="12" xChannelSelector="R" yChannelSelector="G">
        <animate attributeName="scale" values="8;16;8" dur="6s" repeatCount="indefinite" />
      </feDisplacementMap>
    </filter></defs>
  </svg>;
}

function Backdrop({ video, poster, dailymotionPlayerId }: { video: string; poster: string; dailymotionPlayerId?: string }) {
  return <>
    <div className="bio-backdrop" aria-hidden="true">{poster && <Image src={poster} alt="" fill sizes="100vw" loading="eager" />}</div>
    {video && <VideoPlayer src={video} poster={poster} dailymotionPlayerId={dailymotionPlayerId} background title="Vídeo de fundo" />}
  </>;
}

function SetTitle({ title }: { title: string }) {
  const container = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const outer = container.current;
    const inner = text.current;
    if (!outer || !inner) return;
    let active = true;
    const fit = () => {
      if (active && inner.scrollWidth > 0) setScale(Math.min(1, outer.clientWidth / inner.scrollWidth));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    observer.observe(inner);
    void document.fonts.ready.then(fit);
    document.fonts.addEventListener("loadingdone", fit);
    fit();
    return () => {
      active = false;
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [title]);

  return <span ref={container} className="bio-set-title">
    <span ref={text} style={{ transform: `scaleX(${scale})` }}>{title}</span>
  </span>;
}

function Release({ release, dailymotionPlayerId }: { release: BioRelease; dailymotionPlayerId?: string }) {
  const title = release.showTitle && release.title;
  const caption = release.caption;
  const announcement = [release.badge, caption].filter(Boolean).join(" / ");
  const titleText = <SetTitle title={release.title} />;
  const art = release.image && <Image src={release.image} loading="eager" alt={release.alt} width={960} height={960} sizes="(max-width: 600px) 120px, 220px" />;
  return <article className="bio-release">
    {announcement && <div className="bio-release-caption bio-ink">{release.href
      ? <a href={release.href} {...external}>{announcement}</a> : announcement}</div>}
    {title && <h2 className="bio-ink">{release.href ? <a href={release.href} {...external} aria-label={release.title}>{titleText}</a> : titleText}</h2>}
    {release.video ? <div className="bio-release-video"><VideoPlayer src={release.video} poster={release.image} dailymotionPlayerId={dailymotionPlayerId} title={release.title} /></div>
      : release.href && art ? <a className="bio-cover" href={release.href} {...external} aria-label={release.linkText || release.caption || release.alt}>{art}</a>
      : art && <div className="bio-cover">{art}</div>}
  </article>;
}

function CopyContact({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const field = document.createElement("textarea");
      field.value = email;
      field.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      const focused = document.activeElement;
      document.body.append(field);
      field.select();
      const success = document.execCommand("copy");
      field.remove();
      if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
      if (!success) {
        setCopyFailed(true);
        return;
      }
    }
    window.clearTimeout(timer.current);
    setCopied(true);
    timer.current = window.setTimeout(() => setCopied(false), 2600);
  }

  return <div className="bio-contact">
    <button type="button" className="bio-email" data-copied={copied} aria-label={`Copiar e-mail ${email}`} onClick={() => { void copy(); }}>
      <span className="bio-email-address" aria-hidden={copied}><span>{email}</span></span>
      <span className="bio-email-feedback" aria-hidden={!copied}><span>e-mail copiado</span></span>
    </button>
    <span className="sr-only" role="status">{copyFailed ? "Copie o endereço de e-mail manualmente." : copied ? "E-mail copiado" : ""}</span>
  </div>;
}

function ContactLinks({ email, whatsapp, whatsappLabel }: Pick<BioData, "email" | "whatsapp" | "whatsappLabel">) {
  return <div className="bio-contact-links">
    {whatsapp && <a className="bio-whatsapp" href={whatsapp} {...external}>{whatsappLabel || "WhatsApp"}</a>}
    {email && <CopyContact email={email} />}
  </div>;
}

export default function Bio() {
  const [data, setData] = useState(() => currentBio(published as BioData));
  const [kitOpen, setKitOpen] = useState(false);
  const [kitReady, setKitReady] = useState(false);
  const kitButton = useRef<HTMLButtonElement>(null);
  const kitPanel = useRef<HTMLElement>(null);
  function closeKit() {
    if (location.hash === "#media-kit") history.replaceState(history.state, "", location.pathname + location.search);
    setKitOpen(false);
  }
  const kitWasOpened = useRef(false);
  useEffect(() => {
    const syncKit = () => {
      setKitOpen(window.location.hash === "#media-kit");
      setKitReady(true);
    };
    syncKit();
    window.addEventListener("hashchange", syncKit);
    return () => window.removeEventListener("hashchange", syncKit);
  }, []);
  useEffect(() => {
    if (!kitOpen) {
      kitPanel.current?.querySelectorAll("video").forEach((video) => video.pause());
      if (!kitWasOpened.current) return;
      const restoreFocus = window.setTimeout(() => kitButton.current?.focus({ preventScroll: true }), 450);
      return () => window.clearTimeout(restoreFocus);
    }
    kitWasOpened.current = true;
    kitPanel.current?.scrollTo({ top: 0 });
    const focusBack = window.setTimeout(() => kitPanel.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true }), 80);
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") closeKit(); };
    window.addEventListener("keydown", close);
    return () => { window.clearTimeout(focusBack); window.removeEventListener("keydown", close); };
  }, [kitOpen]);
  useEffect(() => {
    if (window.parent !== window && new URLSearchParams(window.location.search).get("preview") === "editor") {
      const receive = (event: MessageEvent) => {
        if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.type !== "bio-draft") return;
        setData(event.data.content as BioData);
      };
      window.addEventListener("message", receive);
      window.parent.postMessage({ type: "bio-preview-ready" }, window.location.origin);
      return () => window.removeEventListener("message", receive);
    }
    const abort = new AbortController();
    void readPage<BioData>("bio", abort.signal).then(({ content }) => {
      if (content && !abort.signal.aborted) setData(currentBio(content));
    }).catch(() => {});
    return () => abort.abort();
  }, []);
  return <main id={kitReady ? undefined : "media-kit"} className="bio" data-kit-open={kitOpen}>
    <InkTexture />
    <Backdrop video={data.backgroundVideo} poster={data.backgroundPoster} dailymotionPlayerId={data.dailymotionPlayerId} />
    <h1 className="sr-only">{data.name}</h1>
    <a className="bio-return-3d" href={sitePath("/bio/")} aria-label="Voltar à bio 3D" title="Voltar à bio 3D">
      <svg viewBox="-100 -100 200 200" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="7">
        <path d="M-32 -72L32 68M32 -72L-32 68M0 -85V-18M-51 -12L0 48L51 -12M0 48V88" />
      </svg>
    </a>
    <nav className="bio-socials" aria-label="Redes sociais" inert={kitOpen}>
      {data.socials.map(({ label, url }, index) => {
        const icon = socialIcons[label] ?? socialIcons[["Instagram", "YouTube", "TikTok", "X / Twitter", "SoundCloud"][index]];
        return url && <a href={url} {...external} key={index} aria-label={label} title={label}>
          {icon ? <Image className="bio-ink" src={`/sites/bio/icons/${icon}-cybersigil.png`} alt="" width={128} height={128} sizes="(max-width: 600px) 52px, 76px" loading="eager" /> : <span>{label}</span>}
        </a>;
      })}
    </nav>
    <button ref={kitButton} type="button" className="bio-media-kit bio-ink" aria-expanded={kitOpen} aria-controls="bio-media-panel" inert={kitOpen} onClick={() => setKitOpen(true)}>Media kit ↗</button>
    <div className="bio-content" inert={kitOpen}>
      <section className="bio-profile" aria-label="Sobre e contato">
        <p className="bio-description bio-ink">{data.description}</p>
        {data.mother && <p className="bio-ink">{data.motherUrl
          ? <a href={data.motherUrl} {...external}>{data.mother}</a> : data.mother}</p>}
        {data.location && <p className="bio-ink">{data.location}</p>}
        {data.tagline && <p className="bio-tagline bio-ink">{data.tagline}</p>}
        <ContactLinks email={data.email} whatsapp={data.whatsapp} whatsappLabel={data.whatsappLabel} />
      </section>
      {data.releases.length > 0 && <section className="bio-releases" aria-label="Lançamentos">
        {data.releases.map((release) => <Release key={release.id} release={release} dailymotionPlayerId={data.dailymotionPlayerId} />)}
      </section>}
    </div>
    <MediaKit panelRef={kitPanel} open={kitOpen} close={closeKit} kit={data.mediaKit ?? defaultMediaKit} name={data.name} email={data.email} whatsapp={data.whatsapp} whatsappLabel={data.whatsappLabel} dailymotionPlayerId={data.dailymotionPlayerId} />
  </main>;
}

function MediaKit({ panelRef, open, close, kit, name, email, whatsapp, whatsappLabel, dailymotionPlayerId }: {
  panelRef: React.RefObject<HTMLElement | null>; open: boolean; close(): void; kit: BioMediaKit; name: string; email: string;
  whatsapp?: string; whatsappLabel?: string; dailymotionPlayerId?: string;
}) {
  const [selectedVenue, setSelectedVenue] = useState<string | null>(null);
  const floating = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = panelRef.current;
    const art = floating.current;
    if (!open || !panel || !art) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let progress = 0;
    let frame = 0;
    const update = () => {
      const target = Math.min(1, Math.max(0, panel.scrollTop / 180));
      progress = reduced ? target : progress + (target - progress) * .14;
      if (Math.abs(target - progress) < .001) progress = target;
      const compactWidth = Math.min(160, Math.max(88, window.innerWidth * .12));
      const compactScale = Math.min(1, compactWidth / art.offsetWidth);
      art.style.setProperty("--kit-video-scale", String(1 - progress * (1 - compactScale)));
      art.style.setProperty("--kit-video-angle", `${-7 * (1 - progress)}deg`);
      art.dataset.compact = String(progress > .9);
      frame = progress === target ? 0 : requestAnimationFrame(update);
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    panel.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    scroll();
    return () => {
      panel.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      cancelAnimationFrame(frame);
    };
  }, [open, panelRef]);
  return <><section ref={panelRef} id="bio-media-panel" className="bio-kit-panel" aria-label="Media kit" inert={!open} aria-hidden={!open}>
    <header className="bio-kit-header">
      <button type="button" className="bio-kit-back bio-ink" onClick={close} aria-label="Voltar para a Bio"><ArrowLeft strokeWidth={2.5} /><span>voltar</span></button>
      <span className="bio-ink">media kit / {name}</span>
    </header>
    <div ref={floating} className="bio-kit-floating" data-open={open} inert={!open} aria-hidden={!open}><div className="bio-kit-float-art"><div className="bio-kit-video-motion">
      <div className="bio-kit-video" aria-label={kit.video ? "Vídeo de apresentação" : "Espaço reservado para vídeo de apresentação"}>
        {kit.video ? <VideoPlayer src={kit.video} poster={kit.videoPoster} active={open} dailymotionPlayerId={dailymotionPlayerId} title="Vídeo de apresentação" />
          : <><Image src={kit.videoPoster || defaultMediaKit.videoPoster} alt="" fill sizes="(max-width: 700px) 44vw, 32vw" /><span className="bio-ink">live experience<br /><small>vídeo em breve</small></span></>}
      </div>
      <Image className="bio-floating-frame" src="/sites/bio/press/ink-frame.png" alt="" fill sizes="(max-width: 700px) 44vw, 32vw" loading="eager" />
    </div></div></div>
    <div className="bio-kit-body">
      <section className="bio-kit-about"><span className="bio-kit-index bio-ink">01 / sobre</span><h2 className="bio-ink">{name}</h2>{kit.introduction.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</section>
      <div className="bio-kit-mosaic" aria-label="Mosaico de fotografias">{kit.photos.map((photo, index) => <KitPhoto key={photo.src + index} photo={photo} index={index} />)}</div>
      <section className="bio-kit-formats"><h2 className="bio-ink">na pista & no palco</h2><ul>{(kit.formats ?? defaultMediaKit.formats)?.map((format, index) => <li key={index}>{format}</li>)}</ul></section>
      <section className="bio-kit-highlights"><h2 className="bio-ink">trajetória em destaque</h2>{(kit.highlights ?? defaultMediaKit.highlights)?.map((highlight, index) => <article key={index}><h3>{highlight.title}</h3><p>{highlight.description}</p></article>)}</section>
      <section className="bio-kit-circuit"><span className="bio-kit-index bio-ink">02 / pistas & conexões</span><h2 className="bio-ink">por onde passei</h2>
        <h3>casas & projetos</h3><ul className="bio-kit-venues" aria-label="Casas e projetos">{Array.from(new Set([...kit.venues, ...kit.events].filter(Boolean))).map((venue, index) => <li key={index}>
          <button type="button" className="bio-venue" aria-pressed={selectedVenue === venue} onClick={() => setSelectedVenue(selectedVenue === venue ? null : venue)}>
            <span className="bio-venue-inner"><span className="bio-venue-front">{venue}</span><span className="bio-venue-back" aria-hidden="true">{venue}</span></span>
          </button>
        </li>)}</ul>
        <h3>cidades</h3><ul>{kit.cities.filter(Boolean).map((city, index) => <li key={index}>{city}</li>)}</ul>
      </section>
      <section className="bio-kit-press"><span className="bio-kit-index bio-ink">03 / imprensa & audiovisual</span><h2 className="bio-ink">na mídia</h2>
        {kit.press.filter((item) => item.url && item.title).map((item, index) => <a key={index} href={item.url} {...external}>
          <PressLogo outlet={item.outlet} /><span className="bio-press-copy"><small>{item.outlet}</small><span>{item.title}<ArrowUpRight size={20} /></span></span>
        </a>)}
      </section>
      <footer className="bio-kit-footer"><h2 className="bio-ink">vamos criar uma experiência?</h2><ContactLinks email={email} whatsapp={whatsapp} whatsappLabel={whatsappLabel} /></footer>
    </div>
  </section>

  </>;
}

function PressLogo({ outlet }: { outlet: string }) {
  const logos: Array<[RegExp, string]> = [[/caras/i, "caras.png"], [/fórum|forum/i, "forum.png"], [/globo|businessland/i, "businessland.png"], [/reuters/i, "reuters.svg"], [/associated|\bap\b/i, "ap.svg"]];
  const logo = logos.find(([match]) => match.test(outlet))?.[1];
  return logo ? <Image className="bio-press-logo" src={`/sites/bio/press/logos/${logo}`} width={100} height={70} alt="" loading="eager" /> : <span className="bio-press-monogram">{outlet.slice(0, 2)}</span>;
}

function KitPhoto({ photo, index }: { photo: BioMediaKit["photos"][number]; index: number }) {
  if (!photo.src) return null;
  return <figure className="bio-kit-photo" data-texture={index % 4}>
    <Image className="bio-kit-portrait" src={photo.src} alt={photo.alt} width={960} height={1440} sizes="(max-width: 700px) 68vw, 24vw" loading="eager" />
    <Image className="bio-kit-frame" src="/sites/bio/press/ink-frame.png" alt="" fill sizes="(max-width: 700px) 68vw, 24vw" loading="eager" />
  </figure>;
}
