export const socialPlatforms = ["Instagram", "YouTube", "TikTok", "X / Twitter", "SoundCloud", "WhatsApp"] as const;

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
  mediaKit?: BioMediaKit;
  name: string;
  tagline: string;
  description: string;
  location: string;
  email: string;
  whatsapp?: string;
  whatsappLabel?: string;
  backgroundVideo: string;
  backgroundPoster: string;
  socials: Array<{ label: string; url: string }>;
  releases: BioRelease[];
};

export type BioMediaKit = {
  video: string;
  videoPoster: string;
  introduction: string;
  venues: string[];
  events: string[];
  cities: string[];
  press: Array<{ title: string; outlet: string; url: string }>;
  photos: Array<{ src: string; alt: string }>;
};

export const bioIntroduction = "Uma experiência sonora e visual que conecta o funk brasileiro à música eletrônica, estética underground e à cultura queer";
export const defaultMediaKit: BioMediaKit = {
  video: "",
  videoPoster: "/sites/bio/press/photo-1.jpg",
  introduction: "Xandrielly Xandon é drag queen, DJ, performer e apresentadora. De Aracaju, em São Paulo, é mother da Haus of Xandon. Sua criação conecta música, performance, imagem e cultura queer.",
  venues: ["High", "Blue Space", "Loppen", "Volt Club", "Eupho", "Igrejinha"],
  events: ["Baile da Sasha", "Move Nite", "Minhoqueens", "Carlos Capslock", "HalloQueen", "Pop&Funk+", "Noitão da Dona Edite"],
  cities: ["São Paulo · SP", "Bauru · SP", "Vitória · ES", "Palmas · TO"],
  press: [
    { outlet: "CARAS Brasil · 2019", title: "Drag: A Arte da Resistência — episódio 2", url: "https://www.youtube.com/watch?v=h5GLktqpiuc" },
    { outlet: "Revista Fórum · 2023", title: "Caps Drag Show / Carlos Capslock", url: "https://revistaforum.com.br/lgbtqiap/concurso-de-drag-queens-promete-agitar-sao-paulo/" },
    { outlet: "Globo / BusinessLand · 2024", title: "Falas de Orgulho — Parada de São Paulo", url: "https://businessland.com.br/case/falas-de-orgulho/" },
    { outlet: "Reuters · 2024", title: "People celebrate LGBTQ+ Pride Parade in São Paulo", url: "https://www.reutersconnect.com/item/people-celebrate-lgbtq-pride-parade-in-sao-paulo/dGFnOnJldXRlcnMuY29tLDIwMjQ6bmV3c21sX1JDMjAzOEFMSkRCQg" },
    { outlet: "Associated Press · 2024", title: "Gay pride revelers in São Paulo reclaim Brazil’s national symbols", url: "https://apnews.com/article/27c64e4b89da74b371e5b33fb401103f" },
  ],
  photos: Array.from({ length: 7 }, (_, index) => ({ src: `/sites/bio/press/photo-${index + 1}.jpg`, alt: `Xandrielly Xandon — retrato artístico ${index + 1}` })),
};

export const emptyRelease: Omit<BioRelease, "id"> = {
  badge: "", caption: "", title: "", showTitle: false, image: "", alt: "", video: "", href: "", linkText: "",
};

export const defaultBio: BioData = {
  designVersion: 5,
  name: "Xandrielly Xandon",
  mother: "",
  motherUrl: "https://www.instagram.com/hausofxandon/",
  mediaKitUrl: "/sites/bio/documents/mediakit-xandrielly-xandon.pdf",
  tagline: "",
  description: bioIntroduction,
  location: "",
  mediaKit: defaultMediaKit,
  email: "assessoriaxandrielly@gmail.com",
  whatsapp: "https://wa.me/5511981107495",
  whatsappLabel: "WhatsApp · +55 11 98110-7495",
  backgroundVideo: "/sites/bio/dreamina-background.mp4",
  backgroundPoster: "/sites/bio/dreamina-poster.webp",
  socials: [
    { label: "Instagram", url: "https://www.instagram.com/xandriellyxandon" },
    { label: "YouTube", url: "https://www.youtube.com/@Xandriellyxandon" },
    { label: "TikTok", url: "https://www.tiktok.com/@xandriellyxandon" },
    { label: "X / Twitter", url: "https://twitter.com/xandrielyxandon" },
    { label: "SoundCloud", url: "https://soundcloud.com/xandriellyxandon/funk-x-tech-remaster" },
    { label: "WhatsApp", url: "https://wa.me/5511981107495" },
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
  if (content.designVersion !== 4 && content.designVersion !== 5) {
    content = { ...content, description: bioIntroduction, mother: "", motherUrl: "", location: "", backgroundVideo: defaultBio.backgroundVideo, backgroundPoster: defaultBio.backgroundPoster };
  }
  return { ...content, designVersion: 5, mediaKit: content.mediaKit ?? defaultMediaKit,
    whatsapp: content.whatsapp ?? defaultBio.whatsapp, whatsappLabel: content.whatsappLabel ?? defaultBio.whatsappLabel,
    socials: content.socials.some((social) => social.label.toLowerCase() === "whatsapp") ? content.socials : [...content.socials, { label: "WhatsApp", url: defaultBio.whatsapp! }],
  };
}
