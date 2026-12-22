"use client";

import Image from "../site-image";
import { sitePath } from "../site-path";
import { VideoPlayer } from "../video-player";
import { videoSource } from "../video-source";
import { readPage } from "../site-data";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { currentBio, defaultBio, defaultMediaKit, emptyRelease, socialPlatforms, type BioData, type BioRelease, type BioMediaKit } from "../bio-data";
import { DragHandle, reorder } from "./drag-handle";
import { savePage, uploadMedia } from "./editor-api";

type Area = "portfolio" | "bio";

export function EditorAreas({ active, onChange }: { active: Area; onChange(area: Area): void }) {
  return <nav className="dashboard-editor-areas" aria-label="Área do editor">
    <button type="button" aria-pressed={active === "portfolio"} onClick={() => onChange("portfolio")}>Portfólio</button>
    <button type="button" aria-pressed={active === "bio"} onClick={() => onChange("bio")}>Bio</button>
  </nav>;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="dashboard-panel"><h2>{title}</h2>{children}</section>;
}

function TextField({ label, value, onChange, multiline = false }: {
  label: string;
  value: string;
  onChange(value: string): void;
  multiline?: boolean;
}) {
  return <div className="editor-field"><label>{label}
    {multiline
      ? <textarea rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
      : <input type="text" value={value} onChange={(event) => onChange(event.target.value)} />}
  </label></div>;
}

function MediaField({ label, value, video, dailymotionPlayerId, onChange, onUpload }: {
  label: string;
  value: string;
  video?: boolean;
  dailymotionPlayerId?: string;
  onChange(value: string): void;
  onUpload(file: File, onChange: (url: string) => void): Promise<void>;
}) {
  const [uploading, setUploading] = useState(false);
  const previewable = /^\/(?!\/)|^https:\/\//.test(value);
  return <div className="editor-field" data-media="true">
    {previewable && <div className="dashboard-thumbnail">
      {video ? <VideoPlayer src={value} title={label} preview dailymotionPlayerId={dailymotionPlayerId} />
        : <Image src={value} fill alt={label} sizes="200px" unoptimized />}
    </div>}
    <TextField label={label} value={value} onChange={onChange} />
    {video && <small>Envie MP4/WebM do dispositivo ou cole um link HTTPS de vídeo, YouTube, Vimeo ou Dailymotion.</small>}
    {video && value && videoSource(value, dailymotionPlayerId).kind === "invalid" && <small role="status">{(() => { const source = videoSource(value, dailymotionPlayerId); return source.kind === "invalid" ? source.error : ""; })()}</small>}
    <label className="editor-upload">{uploading ? "Enviando…" : "Enviar arquivo"}
      <input type="file" disabled={uploading}
        accept={video ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp,image/avif,image/gif"}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          event.target.value = "";
          setUploading(true);
          void onUpload(file, onChange).finally(() => setUploading(false));
        }} />
    </label>
    {value && <button type="button" className="dashboard-remove" disabled={uploading} onClick={() => onChange("")}>Remover mídia</button>}
  </div>;
}

const profileFields = { name: "Título", tagline: "Chamada adicional (opcional)", mother: "Texto da House", motherUrl: "Instagram da House", description: "Descrição", location: "Localização", email: "E-mail", whatsapp: "Link do WhatsApp", whatsappLabel: "Texto do WhatsApp acima do e-mail" } as const;
const releaseFields = { badge: "Chamada acima da capa", caption: "Texto abaixo da capa", title: "Nome do set", alt: "Descrição da imagem",
  href: "Link do lançamento", linkText: "Texto do link" } as const;

export function BioEditor({ active, onChangeArea, onLogout }: { active: boolean; onChangeArea(area: Area): void; onLogout(): void }) {
  const [data, setData] = useState(defaultBio);
  const [revision, setRevision] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [status, setStatus] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [preview, setPreview] = useState(true);
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(data);

  useEffect(() => {
    const abort = new AbortController();
    void readPage<BioData>("bio", abort.signal)
      .then((result) => { setData(currentBio(result.content)); setRevision(result.revision); setLoaded(true); })
      .catch((error: Error) => { if (!abort.signal.aborted) setStatus(error.message); });
    return () => abort.abort();
  }, []);

  function broadcast() {
    frame.current?.contentWindow?.postMessage({ type: "bio-draft", content: latest.current }, window.location.origin);
  }

  useEffect(() => {
    latest.current = data;
    if (!active || !preview) return;
    const timer = window.setTimeout(broadcast, 100);
    return () => window.clearTimeout(timer);
  }, [data, active, preview]);

  useEffect(() => {
    function ready(event: MessageEvent) {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow
        && event.data?.type === "bio-preview-ready") broadcast();
    }
    window.addEventListener("message", ready);
    return () => window.removeEventListener("message", ready);
  }, []);

  function field<K extends keyof BioData>(key: K, value: BioData[K]) {
    setData((current) => ({ ...current, [key]: value }));
  }

  function releaseField<K extends keyof BioRelease>(id: string, key: K, value: BioRelease[K]) {
    setData((current) => ({ ...current, releases: current.releases.map((item) => item.id === id ? { ...item, [key]: value } : item) }));
  }

  const kit = data.mediaKit ?? defaultMediaKit;
  function kitField<K extends keyof BioMediaKit>(key: K, value: BioMediaKit[K]) {
    setData((current) => ({ ...current, mediaKit: { ...(current.mediaKit ?? defaultMediaKit), [key]: value } }));
  }

  async function upload(file: File, apply: (url: string) => void) {
    setUploads((count) => count + 1);
    setStatus("");
    try {
      apply(await uploadMedia(file));
    } catch (error) {
      setStatus((error as Error).message);
    } finally {
      setUploads((count) => count - 1);
    }
  }

  async function save() {
    setSaving(true);
    setStatus("");
    try {
      setRevision(await savePage("bio", data, revision));
      setStatus("Alterações salvas na Bio.");
    } catch (error) {
      setStatus((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!active) return null;

  return <main className="dashboard-shell" data-preview={preview}>
    <aside className="dashboard-sidebar">
      <a className="dashboard-brand" href={sitePath("/bio/")} target="_blank" rel="noopener noreferrer">Xandrielly<span>Bio</span></a>
      <nav aria-label="Seções da Bio" className="dashboard-bio-nav">
        <a href="#bio-profile-editor">Perfil</a><a href="#bio-socials-editor">Redes sociais</a><a href="#bio-releases-editor">Lançamentos</a><a href="#bio-kit-editor">Media kit</a>
      </nav>
      <button className="dashboard-logout" type="button" onClick={onLogout}>Sair</button>
    </aside>
    <div className="dashboard-main">
      <EditorAreas active="bio" onChange={onChangeArea} />
      <header className="dashboard-top">
        <h1>Bio</h1>
        <div className="dashboard-actions">
          <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? "Ocultar prévia" : "Exibir prévia"}</button>
          <button className="dashboard-primary" type="button" disabled={!loaded || saving || !!uploads} onClick={() => { void save(); }}>
            {saving ? "Salvando…" : uploads ? "Enviando arquivos…" : "Salvar Bio"}
          </button>
        </div>
        {status && <p className="dashboard-message" role="status">{status}</p>}
      </header>
      {loaded && <>
        <div id="bio-profile-editor"><Panel title="Perfil e fundo">
          <TextField label="Player ID do Dailymotion (opcional; necessário para links dessa plataforma)" value={data.dailymotionPlayerId ?? ""} onChange={(value) => field("dailymotionPlayerId", value)} />
          <small>No Dailymotion Studio, configure este Player com reprodução automática, sem controles e sem logotipo. Arquivos e YouTube/Vimeo dispensam este campo.</small>
          <div className="dashboard-form-grid">{(Object.keys(profileFields) as (keyof typeof profileFields)[]).map((key) =>
            <TextField key={key} label={profileFields[key]} value={data[key] ?? ""} multiline={key === "description"} onChange={(value) => field(key, value)} />)}</div>
          <div className="dashboard-form-grid">
            <MediaField label="Vídeo de fundo" value={data.backgroundVideo} video dailymotionPlayerId={data.dailymotionPlayerId} onChange={(value) => field("backgroundVideo", value)} onUpload={upload} />
            <MediaField label="Imagem do fundo quando o vídeo está parado" value={data.backgroundPoster} onChange={(value) => field("backgroundPoster", value)} onUpload={upload} />
          </div>
        </Panel></div>
        <div id="bio-kit-editor"><Panel title="Media kit — painel lateral">
          <TextField label="Apresentação" value={kit.introduction} multiline onChange={(value) => kitField("introduction", value)} />
          <TextField label="Formatos de apresentação (um por linha)" value={(kit.formats ?? defaultMediaKit.formats ?? []).join("\n")} multiline onChange={(value) => kitField("formats", value.split("\n"))} />
          <h3>Destaques da trajetória</h3>
          {(kit.highlights ?? defaultMediaKit.highlights ?? []).map((highlight, index, highlights) => <div className="dashboard-form-grid" key={index}>
            <TextField label="Ano / marco" value={highlight.title} onChange={(title) => kitField("highlights", highlights.map((item, i) => i === index ? { ...item, title } : item))} />
            <TextField label="Descrição do marco" value={highlight.description} multiline onChange={(description) => kitField("highlights", highlights.map((item, i) => i === index ? { ...item, description } : item))} />
            <button type="button" onClick={() => kitField("highlights", highlights.filter((_, i) => i !== index))}>Remover destaque</button>
          </div>)}
          <button type="button" onClick={() => kitField("highlights", [...(kit.highlights ?? defaultMediaKit.highlights ?? []), { title: "", description: "" }])}>Adicionar destaque</button>
          <div className="dashboard-form-grid">
            <MediaField label="Vídeo de apresentação no topo" value={kit.video} video dailymotionPlayerId={data.dailymotionPlayerId} onUpload={upload} onChange={(value) => kitField("video", value)} />
            <MediaField label="Capa do vídeo / espaço reservado" value={kit.videoPoster} onUpload={upload} onChange={(value) => kitField("videoPoster", value)} />
          </div>
          {([ ["venues", "Casas (uma por linha)"], ["events", "Festas e projetos (um por linha)"], ["cities", "Cidades (uma por linha)"] ] as const).map(([key, label]) =>
            <TextField key={key} label={label} value={kit[key].join("\n")} multiline onChange={(value) => kitField(key, value.split("\n"))} />)}
          <h3>Matérias e audiovisual</h3>
          <ol className="editor-list" data-sort-list>{kit.press.map((item, index) => <li key={index} data-sort-index={index}>
            <div className="editor-row"><DragHandle index={index} length={kit.press.length} label={item.outlet || "Matéria"} locked={!!uploads}
              onMove={(target) => kitField("press", reorder(kit.press, index, target))} />
              <strong>{item.outlet || "Nova matéria"}</strong>
              <button type="button" onClick={() => kitField("press", kit.press.filter((_, i) => i !== index))}>Remover</button></div>
            {([ ["outlet", "Veículo e ano"], ["title", "Título"], ["url", "Link da matéria"] ] as const).map(([key, label]) =>
              <TextField key={key} label={label} value={item[key]} onChange={(value) => kitField("press", kit.press.map((entry, i) => i === index ? { ...entry, [key]: value } : entry))} />)}
          </li>)}</ol>
          <button type="button" onClick={() => kitField("press", [...kit.press, { title: "", outlet: "", url: "" }])}>Adicionar matéria</button>
          <h3>Fotos e molduras</h3>
          <ol className="editor-list" data-sort-list>{kit.photos.map((photo, index) => <li key={index} data-sort-index={index}>
            <div className="editor-row"><DragHandle index={index} length={kit.photos.length} label={`Foto ${index + 1}`} locked={!!uploads}
              onMove={(target) => kitField("photos", reorder(kit.photos, index, target))} /><strong>Foto {index + 1}</strong>
              <button type="button" disabled={!!uploads} onClick={() => kitField("photos", kit.photos.filter((_, i) => i !== index))}>Remover foto</button></div>
            <MediaField label="Fotografia" value={photo.src} onUpload={upload}
              onChange={(src) => setData((current) => { const currentKit = current.mediaKit ?? defaultMediaKit; return { ...current, mediaKit: { ...currentKit, photos: currentKit.photos.map((entry, i) => i === index ? { ...entry, src } : entry) } }; })} />
            <TextField label="Descrição acessível" value={photo.alt} onChange={(alt) => kitField("photos", kit.photos.map((entry, i) => i === index ? { ...entry, alt } : entry))} />
          </li>)}</ol>
          <button type="button" disabled={!!uploads} onClick={() => kitField("photos", [...kit.photos, { src: "", alt: "" }])}>Adicionar foto</button>
        </Panel></div>
        <div id="bio-socials-editor"><Panel title="Redes sociais">
          {data.socials.map((social, index) => <div className="dashboard-form-grid" key={index}>
            <TextField label={`Nome do link ${socialPlatforms[index] ?? index + 1}`} value={social.label}
              onChange={(label) => setData((current) => ({ ...current, socials: current.socials.map((item, i) => i === index ? { ...item, label } : item) }))} />
            <TextField label="Endereço" value={social.url}
              onChange={(url) => setData((current) => ({ ...current, socials: current.socials.map((item, i) => i === index ? { ...item, url } : item) }))} />
          </div>)}
        </Panel></div>
        <div id="bio-releases-editor"><Panel title="Lançamentos">
          <ol className="editor-list" data-sort-list>{data.releases.map((item, index) =>
            <li key={item.id} data-sort-index={index}>
              <div className="editor-row">
                <DragHandle index={index} length={data.releases.length} label={item.caption || "Lançamento"} locked={!!uploads}
                  onMove={(target) => field("releases", reorder(data.releases, index, target))} />
                <button type="button" aria-expanded={expanded === item.id} onClick={() => setExpanded(expanded === item.id ? null : item.id)}>
                  {item.caption || item.title || "Novo lançamento"}
                </button>
                <button type="button" className="dashboard-remove" disabled={!!uploads} onClick={() => field("releases", data.releases.filter((entry) => entry.id !== item.id))}>Remover</button>
              </div>
              {expanded === item.id && <>
                <div className="dashboard-form-grid">{(Object.keys(releaseFields) as (keyof typeof releaseFields)[]).map((key) =>
                  <TextField key={key} label={releaseFields[key]} value={item[key]} onChange={(value) => releaseField(item.id, key, value)} />)}</div>
                <label className="dashboard-bio-check"><input type="checkbox" checked={item.showTitle}
                  onChange={(event) => releaseField(item.id, "showTitle", event.target.checked)} /> Exibir nome do set na Bio</label>
                <div className="dashboard-form-grid">
                  <MediaField label="Imagem de capa" value={item.image} onChange={(value) => releaseField(item.id, "image", value)} onUpload={upload} />
                  <MediaField label="Vídeo" value={item.video} video dailymotionPlayerId={data.dailymotionPlayerId} onChange={(value) => releaseField(item.id, "video", value)} onUpload={upload} />
                </div>
              </>}
            </li>)}</ol>
          <button type="button" disabled={data.releases.length >= 100} onClick={() => {
            const id = crypto.randomUUID();
            field("releases", [...data.releases, { ...emptyRelease, id }]);
            setExpanded(id);
          }}>Adicionar lançamento</button>
        </Panel></div>
      </>}
    </div>
    {preview && <aside className="dashboard-preview">
      <header><strong>Prévia da Bio</strong><small>Rascunho</small></header>
      <iframe ref={frame} src={sitePath("/bio/completa/?preview=editor")} title="Prévia da Bio" onLoad={broadcast} />
    </aside>}
  </main>;
}
