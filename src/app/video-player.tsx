"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { sitePath } from "./site-path";
import { videoSource } from "./video-source";
import "./video-player.css";

type Controller = { play(): void | Promise<unknown>; pause(): void | Promise<unknown>; volume(muted: boolean): void | Promise<unknown>; destroy(): void | Promise<unknown> };
type YTPlayer = { playVideo(): void; pauseVideo(): void; mute(): void; unMute(): void; destroy(): void };
type RemotePlayer = { play(): Promise<unknown>; pause(): Promise<unknown>; setVolume(value: number): Promise<unknown>; destroy(): Promise<unknown> };
type SDKWindow = Window & {
  onYouTubeIframeAPIReady?: () => void;
  YT?: { Player: new (element: HTMLElement, options: Record<string, unknown>) => YTPlayer };
  Vimeo?: { Player: new (element: HTMLElement, options: Record<string, unknown>) => RemotePlayer };
  dailymotion?: { createPlayer(id: string, options: Record<string, unknown>): Promise<RemotePlayer> };
};
const scripts = new Map<string, Promise<void>>();
function loadScript(src: string) {
  let pending = scripts.get(src);
  if (!pending) {
    pending = new Promise<void>((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = src; tag.async = true;
      tag.onload = () => resolve();
      tag.onerror = () => { scripts.delete(src); tag.remove(); reject(new Error("Não foi possível carregar o player. Tente novamente.")); };
      document.body.append(tag);
    });
    scripts.set(src, pending);
  }
  return pending;
}
let youtubeReady: Promise<void> | undefined;
function loadYouTube() {
  const sdk = window as SDKWindow;
  if (sdk.YT?.Player) return Promise.resolve();
  return youtubeReady ??= new Promise<void>((resolve, reject) => {
    const previous = sdk.onYouTubeIframeAPIReady;
    sdk.onYouTubeIframeAPIReady = () => { previous?.(); resolve(); };
    void loadScript("https://www.youtube.com/iframe_api").catch((error) => { youtubeReady = undefined; reject(error); });
  });
}

type Props = { src: string; poster?: string; title?: string; active?: boolean; background?: boolean; preview?: boolean; dailymotionPlayerId?: string };
export function VideoPlayer(props: Props) {
  return <Player key={`${props.src}|${props.dailymotionPlayerId ?? ""}`} {...props} />;
}
function Player({ src, poster, title = "Vídeo", active = true, background = false, preview = false, dailymotionPlayerId }: Props) {
  const source = videoSource(src, dailymotionPlayerId);
  const host = useRef<HTMLDivElement>(null);
  const native = useRef<HTMLVideoElement>(null);
  const controller = useRef<Controller | null>(null);
  const activeRef = useRef(active);
  const [muted, setMuted] = useState(true);
  const [ready, setReady] = useState(source.kind === "file");
  const [error, setError] = useState("");
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const kind = source.kind;

  useEffect(() => {
    activeRef.current = active;
    const element = native.current;
    if (element) {
      if (!active) element.pause();
      else if (!preview) void element.play().catch(() => {});
    }
    const remote = controller.current;
    if (remote) void Promise.resolve(active && !preview ? remote.play() : remote.pause()).catch(() => {});
  }, [active, preview]);

  useEffect(() => {
    if (kind === "file" || kind === "invalid" || !host.current) return;
    let cancelled = false;
    let instance: Controller | undefined;
    const container = document.createElement("div");
    container.id = `bio-video-${id}`;
    host.current.append(container);
    const start = async () => {
      const sdk = window as SDKWindow;
      const parsed = videoSource(src, dailymotionPlayerId);
      if (parsed.kind === "youtube") {
        await loadYouTube();
        if (cancelled || !sdk.YT) return;
        let playerReady = false;
        const player = new sdk.YT.Player(container, {
          videoId: parsed.id, width: "100%", height: "100%",
          playerVars: { autoplay: preview ? 0 : 1, controls: preview ? 1 : 0, playsinline: 1, mute: 1, loop: 1, playlist: parsed.id, rel: 0, fs: 0, disablekb: preview ? 0 : 1, origin: window.location.origin },
          events: {
            onReady: () => { if (cancelled) return; playerReady = true; setReady(true); player.mute(); if (activeRef.current && !preview) player.playVideo(); else player.pauseVideo(); },
            onError: () => { if (!cancelled) setError("O YouTube não permitiu reproduzir este vídeo aqui. Confira as permissões de incorporação do vídeo."); },
          },
        });
        instance = { play: () => { if (playerReady) player.playVideo(); }, pause: () => { if (playerReady) player.pauseVideo(); }, volume: (silent) => { if (playerReady) { if (silent) player.mute(); else player.unMute(); } }, destroy: () => player.destroy() };
      } else if (parsed.kind === "vimeo") {
        await loadScript("https://player.vimeo.com/api/player.js");
        if (cancelled || !sdk.Vimeo) return;
        const player = new sdk.Vimeo.Player(container, { url: parsed.src, autoplay: !preview && activeRef.current, muted: true, loop: true, controls: preview, title: false, byline: false, portrait: false });
        instance = { play: () => player.play(), pause: () => player.pause(), volume: (silent) => player.setVolume(silent ? 0 : 1), destroy: () => player.destroy() };
      } else if (parsed.kind === "dailymotion") {
        await loadScript(`https://geo.dailymotion.com/libs/player/${parsed.playerId}.js`);
        if (cancelled || !sdk.dailymotion) return;
        const player = await sdk.dailymotion.createPlayer(container.id, { video: parsed.id, player: parsed.playerId, params: { mute: true, loop: true } });
        instance = { play: () => player.play(), pause: () => player.pause(), volume: (silent) => player.setVolume(silent ? 0 : 1), destroy: () => player.destroy() };
        await player.setVolume(0);
        if (activeRef.current && !preview) await player.play(); else await player.pause();
      }
      if (cancelled) { void instance?.destroy(); return; }
      controller.current = instance ?? null;
      if (parsed.kind !== "youtube") setReady(true);
      if (instance && (!activeRef.current || preview)) await instance.pause();
    };
    void start().catch(() => { if (!cancelled) setError("Não foi possível reproduzir este vídeo. Confira o link e as permissões da plataforma."); });
    return () => {
      cancelled = true;
      controller.current = null;
      if (instance) void Promise.resolve(instance.destroy()).catch(() => {});
      container.remove();
    };
  }, [src, kind, dailymotionPlayerId, id, preview]);

  async function toggleSound() {
    const next = !muted;
    try {
      if (native.current) { native.current.muted = next; await native.current.play(); }
      if (controller.current) { await controller.current.volume(next); await controller.current.play(); }
      setMuted(next);
    } catch { setError("Toque novamente para ativar o som ou verifique as permissões de reprodução do navegador."); }
  }
  const message = source.kind === "invalid" ? source.error : error;
  const audio = !preview && !message && ready && <button type="button" className={background ? "bio-audio" : "bio-video-audio"} onClick={() => { void toggleSound(); }}
    aria-label={muted ? `Ligar som: ${title}` : `Desligar som: ${title}`} aria-pressed={!muted}>
    {muted ? <VolumeX size={19} aria-hidden="true" /> : <Volume2 size={19} aria-hidden="true" />}
  </button>;
  return <>
    <div className={`bio-video-player${background ? " bio-backdrop bio-video-background" : ""}`} style={poster ? { backgroundImage: `url(${JSON.stringify(sitePath(poster))})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
      {kind === "file" ? <video ref={native} src={sitePath(src)} poster={sitePath(poster || undefined)} autoPlay={!preview && active} muted={muted} playsInline loop controls={preview} preload={preview ? "metadata" : "auto"}
        onError={() => setError("Este link não contém um vídeo reproduzível. Use um arquivo MP4/WebM ou um link do YouTube, Vimeo ou Dailymotion.")} />
        : kind !== "invalid" && <div className="bio-provider-host" ref={host} />}
      {message && <p className="bio-video-error" role="status">{message}</p>}
      {!background && audio}
    </div>
    {background && audio}
  </>;
}
