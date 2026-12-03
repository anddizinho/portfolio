"use client";

import Image from "../site-image";
import { sitePath } from "../site-path";
import { readPage } from "../site-data";
import published from "../published-bio.json";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { currentBio, type BioData, type BioRelease } from "../bio-data";
import "./bio.css";

const external = { target: "_blank", rel: "noopener noreferrer" };
const socialIcons: Record<string, string> = {
  Instagram: "instagram", YouTube: "youtube", TikTok: "tiktok",
  "X / Twitter": "twitter", Twitter: "twitter", X: "twitter", SoundCloud: "soundcloud",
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

function Backdrop({ video, poster }: { video: string; poster: string }) {
  const motion = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const element = motion.current;
    if (!element) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      if (preference.matches) element?.pause();
      else void element?.play().catch(() => {});
    }
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, [video]);
  function toggleAudio() {
    const element = motion.current;
    if (!element) return;
    element.muted = !element.muted;
    setMuted(element.muted);
    if (element.paused) void element.play().catch(() => {
      element.muted = true;
      setMuted(true);
    });
  }

  return <>
    <div className="bio-backdrop" aria-hidden="true">
    {poster && <Image src={poster} alt="" fill sizes="100vw" loading="eager" />}
    {video && <video ref={motion} src={sitePath(video)} poster={sitePath(poster || undefined)} autoPlay muted={muted} playsInline loop preload="auto"
      onVolumeChange={() => { if (motion.current) setMuted(motion.current.muted); }} />}
    </div>
    {video && <button type="button" className="bio-audio" onClick={toggleAudio}
      aria-label={muted ? "Ligar som do vídeo" : "Desligar som do vídeo"} aria-pressed={!muted}>
      {muted ? <VolumeX size={19} aria-hidden="true" /> : <Volume2 size={19} aria-hidden="true" />}
    </button>}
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

function Release({ release }: { release: BioRelease }) {
  const title = release.showTitle && release.title;
  const caption = release.caption === "Novo DJset" ? "novo set" : release.caption;
  const announcement = [release.badge, caption].filter(Boolean).join(" / ").toLocaleLowerCase("pt-BR");
  const titleText = <SetTitle title={release.title} />;
  const art = release.image && <Image src={release.image} alt={release.alt} width={960} height={960} sizes="(max-width: 600px) 120px, 220px" />;
  return <article className="bio-release">
    {announcement && <div className="bio-release-caption bio-ink">{release.href
      ? <a href={release.href} {...external}>{announcement}</a> : announcement}</div>}
    {title && <h2 className="bio-ink">{release.href ? <a href={release.href} {...external} aria-label={release.title}>{titleText}</a> : titleText}</h2>}
    {release.video ? <video className="bio-release-video" src={sitePath(release.video)} poster={sitePath(release.image || undefined)} controls playsInline preload="metadata" />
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
      <span className="bio-email-address" aria-hidden={copied}><span className="bio-ink">{email}</span></span>
      <span className="bio-email-feedback" aria-hidden={!copied}><span className="bio-ink">e-mail copiado</span></span>
    </button>
    <span className="sr-only" role="status">{copyFailed ? "Copie o endereço de e-mail manualmente." : copied ? "E-mail copiado" : ""}</span>
  </div>;
}

export default function Bio() {
  const [data, setData] = useState(() => currentBio(published as BioData));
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
  return <main className="bio">
    <InkTexture />
    <Backdrop video={data.backgroundVideo} poster={data.backgroundPoster} />
    <h1 className="sr-only">{data.name}</h1>
    {data.mediaKitUrl && <a className="bio-media-kit bio-ink" href={sitePath(data.mediaKitUrl)} {...external}>Media kit ↗</a>}
    <nav className="bio-socials" aria-label="Redes sociais">
      {data.socials.map(({ label, url }, index) => {
        const icon = socialIcons[label] ?? socialIcons[["Instagram", "YouTube", "TikTok", "X / Twitter", "SoundCloud"][index]];
        return url && <a href={url} {...external} key={index} aria-label={label} title={label}>
          {icon ? <Image className="bio-ink" src={`/sites/bio/icons/${icon}-cybersigil.png`} alt="" width={128} height={128} sizes="(max-width: 600px) 52px, 76px" loading="eager" /> : <span>{label}</span>}
        </a>;
      })}
    </nav>
    <div className="bio-content">
      <section className="bio-profile" aria-label="Sobre e contato">
        <p className="bio-description bio-ink">{data.description}</p>
        {data.mother && <p className="bio-ink">{data.motherUrl
          ? <a href={data.motherUrl} {...external}>{data.mother}</a> : data.mother}</p>}
        {data.location && <p className="bio-ink">{data.location}</p>}
        {data.email && <CopyContact email={data.email} />}
        {data.tagline && <p className="bio-ink">{data.tagline}</p>}
      </section>
      {data.releases.length > 0 && <section className="bio-releases" aria-label="Lançamentos">
        {data.releases.map((release) => <Release key={release.id} release={release} />)}
      </section>}
    </div>
  </main>;
}
