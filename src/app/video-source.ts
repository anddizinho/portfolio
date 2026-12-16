export type VideoSource =
  | { kind: "file"; src: string }
  | { kind: "youtube" | "vimeo"; id: string; src: string }
  | { kind: "dailymotion"; id: string; playerId: string; src: string }
  | { kind: "invalid"; error: string; src: string };

export function videoSource(value: string, dailymotionPlayerId = ""): VideoSource {
  const src = value.trim();
  if (src.startsWith("/") && !src.startsWith("//")) return { kind: "file", src };
  let url: URL;
  try { url = new URL(src); } catch { return { kind: "invalid", src, error: "Cole um link completo de vídeo ou envie um arquivo." }; }
  if (url.protocol !== "https:") return { kind: "invalid", src, error: "Use um link HTTPS de vídeo." };
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  if (["youtube.com", "youtube-nocookie.com", "youtu.be"].includes(host)) {
    const id = host === "youtu.be" ? url.pathname.split("/")[1]
      : url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? { kind: "youtube", id, src }
      : { kind: "invalid", src, error: "Use o link de um vídeo específico do YouTube." };
  }
  if (["vimeo.com", "player.vimeo.com"].includes(host)) {
    const id = url.pathname.match(/(?:^|\/)(\d+)(?:\/|$)/)?.[1];
    return id ? { kind: "vimeo", id, src } : { kind: "invalid", src, error: "Use o link de um vídeo específico do Vimeo." };
  }
  if (["dailymotion.com", "geo.dailymotion.com", "dai.ly"].includes(host)) {
    const id = url.searchParams.get("video") || (host === "dai.ly" ? url.pathname.split("/")[1] : url.pathname.match(/\/video\/([\w]+)/)?.[1]);
    const playerId = url.pathname.match(/\/player\/([\w]+)\.(?:html|js)/)?.[1] || dailymotionPlayerId.trim();
    if (!id || !/^\w+$/.test(id)) return { kind: "invalid", src, error: "Use o link de um vídeo específico do Dailymotion." };
    if (!/^\w+$/.test(playerId)) return { kind: "invalid", src, error: "Para incorporar Dailymotion, informe o Player ID do seu Dailymotion Studio no campo abaixo." };
    return { kind: "dailymotion", id, playerId, src };
  }
  return { kind: "file", src };
}
