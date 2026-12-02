"use client";

import Image from "../site-image";
import { sitePath } from "../site-path";
import { readPage } from "../site-data";
import published from "../published-bio.json";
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
    <defs><filter id="bio-dirty-ink" x="-8%" y="-20%" width="116%" height="140%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".68" numOctaves="3" seed="12" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 -3" result="ink" />
      <feComposite in="SourceGraphic" in2="ink" operator="in" result="worn" />
      <feDisplacementMap in="worn" in2="grain" scale="1.3" xChannelSelector="R" yChannelSelector="G" />
    </filter></defs>
  </svg>;
}

function Backdrop({ video, poster }: { video: string; poster: string }) {
  const motion = useRef<HTMLVideoElement>(null);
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
  return <div className="bio-backdrop" aria-hidden="true">
    {poster && <Image src={poster} alt="" fill sizes="100vw" loading="eager" />}
    {video && <video ref={motion} src={sitePath(video)} poster={sitePath(poster || undefined)} autoPlay muted playsInline loop preload="auto" />}
  </div>;
}

function Release({ release }: { release: BioRelease }) {
  const title = release.showTitle && release.title;
  const art = release.image && <Image src={release.image} alt={release.alt} width={960} height={960} sizes="(max-width: 600px) 120px, 220px" />;
  return <article className="bio-release">
    {title && <h2>{release.href ? <a href={release.href} {...external}>{release.title}</a> : release.title}</h2>}
    {release.video ? <video className="bio-release-video" src={sitePath(release.video)} poster={sitePath(release.image || undefined)} controls playsInline preload="metadata" />
      : release.href && art ? <a className="bio-cover" href={release.href} {...external} aria-label={release.linkText || release.caption || release.alt}>{art}</a>
      : art && <div className="bio-cover">{art}</div>}
    {(release.badge || release.caption || release.href) && <div className="bio-release-footer">
      <div className="bio-release-caption">
        {release.badge && <span className="bio-badge">{release.badge}</span>}
        {release.caption && <span>{release.caption}</span>}
      </div>
      {release.href && <a className="bio-release-link" href={release.href} {...external}>{release.linkText || "Abrir lançamento"}</a>}
    </div>}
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
    <button type="button" className="bio-email" aria-label={`Copiar e-mail ${email}`} onClick={() => { void copy(); }}>
      <span data-copied={copied}>{copied ? "E-mail copiado" : email}</span>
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
    <nav className="bio-socials" aria-label="Redes sociais">
      {data.socials.map(({ label, url }, index) => {
        const icon = socialIcons[label] ?? socialIcons[["Instagram", "YouTube", "TikTok", "X / Twitter", "SoundCloud"][index]];
        return url && <a href={url} {...external} key={index} aria-label={label} title={label}>
          {icon ? <Image src={`/sites/bio/icons/${icon}-cybersigil.png`} alt="" width={128} height={128} sizes="(max-width: 600px) 52px, 76px" loading="eager" /> : <span>{label}</span>}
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
