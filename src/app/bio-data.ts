export const socialPlatforms = ["Instagram", "YouTube", "TikTok", "X / Twitter", "SoundCloud"] as const;

export type BioRelease = {
  id: string;
  badge: string;
  caption: string;
  title: string;
  showTitle: boolean;
  image: string;
  alt: string;
  video: string;
  href: string;
  linkText: string;
};

export type BioData = {
  designVersion?: number;
  mother?: string;
  motherUrl?: string;
  mediaKitUrl?: string;
  name: string;
  tagline: string;
  description: string;
  location: string;
  email: string;
  backgroundVideo: string;
  backgroundPoster: string;
  socials: Array<{ label: string; url: string }>;
  releases: BioRelease[];
};

export const emptyRelease: Omit<BioRelease, "id"> = {
  badge: "", caption: "", title: "", showTitle: false, image: "", alt: "", video: "", href: "", linkText: "",
};

export const defaultBio: BioData = {
  designVersion: 2,
  name: "Xandrielly Xandon",
  mother: "Mother @hausofxandon",
  motherUrl: "https://www.instagram.com/hausofxandon/",
  mediaKitUrl: "/sites/bio/documents/mediakit-xandrielly-xandon.pdf",
  tagline: "",
  description: "DJ - PERFORMER - APRESENTADORA",
  location: "De Aracaju - Em SP",
  email: "assessoriaxandrielly@gmail.com",
  backgroundVideo: "/sites/bio/dreamina-background.mp4",
  backgroundPoster: "/sites/bio/dreamina-poster.webp",
  socials: [
    { label: "Instagram", url: "https://www.instagram.com/xandriellyxandon" },
    { label: "YouTube", url: "https://www.youtube.com/@Xandriellyxandon" },
    { label: "TikTok", url: "https://www.tiktok.com/@xandriellyxandon" },
    { label: "X / Twitter", url: "https://twitter.com/xandrielyxandon" },
    { label: "SoundCloud", url: "https://soundcloud.com/xandriellyxandon/funk-x-tech-remaster" },
  ],
  releases: [{
    ...emptyRelease,
    id: "funk-x-tech",
    badge: "Out Now",
    caption: "Novo DJset",
    title: "F͉ͮ͑Ů̬ͫN̩̝̔ͧ̾K͈̩͐ͮ~̝̃X̥ͥ̕~̝̣̉̃͗T͕ͫÊ̟C̢͙ͬ͌̏H̗ͥ̓~̫ͫ̏R͎͂E̠͓ͦͫM̡̲̅͑̈Ǎ̲͊Š̖T̪͒ͬḘ̌̓ͭR͈͓̈́̏",
    showTitle: true,
    image: "/sites/bio/cover-funk-x-tech-clear.png",
    alt: "CD em caixa transparente com um retrato de Xandrielly Xandon num cubo de vidro",
    href: "https://soundcloud.com/xandriellyxandon/funk-x-tech-remaster",
    linkText: "Ouvir no SoundCloud",
  }],
};

export function currentBio(content: BioData | null): BioData {
  if (!content) return defaultBio;
  if (content.designVersion === 2) return { ...content, mediaKitUrl: content.mediaKitUrl ?? defaultBio.mediaKitUrl };
  return {
    ...content,
    designVersion: 2,
    tagline: defaultBio.tagline,
    description: defaultBio.description,
    location: defaultBio.location,
    mother: defaultBio.mother,
    motherUrl: defaultBio.motherUrl,
    mediaKitUrl: content.mediaKitUrl ?? defaultBio.mediaKitUrl,
    backgroundVideo: defaultBio.backgroundVideo,
    backgroundPoster: defaultBio.backgroundPoster,
    releases: content.releases.map((release) => release.id === "funk-x-tech"
      ? { ...release, title: defaultBio.releases[0].title, showTitle: true,
          href: defaultBio.releases[0].href, image: defaultBio.releases[0].image }
      : release),
  };
}
