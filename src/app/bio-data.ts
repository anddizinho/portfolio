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
  dailymotionPlayerId?: string;
  backgroundVideo: string;
  backgroundPoster: string;
  socials: Array<{ label: string; url: string }>;
  releases: BioRelease[];
};

export type BioMediaKit = {
  video: string;
  videoPoster: string;
  introduction: string;
  formats?: string[];
  highlights?: Array<{ title: string; description: string }>;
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
  introduction: "De Aracaju, em São Paulo, Xandrielly Xandon é drag queen, DJ, performer, apresentadora e criadora. Sua pesquisa aproxima o funk brasileiro da música eletrônica e transforma a pista em uma experiência sonora e visual, atravessada pela estética underground, pela experimentação de imagem e pela cultura queer.\n\nMother da Haus of Xandon, conecta sua trajetória individual à criação coletiva e à maternidade drag. Música, figurino, maquiagem e audiovisual fazem parte de uma mesma linguagem: uma presença artística que se constrói tanto na cabine quanto no palco.\n\nCom registros públicos de atuação desde 2018, sua trajetória inclui o documentário Drag: A Arte da Resistência, da CARAS Brasil, a seleção para o Caps Drag Show, do Carlos Capslock, e a participação na ação Falas de Orgulho, da Globo, na Parada de São Paulo. Seu trabalho circula por casas, festas e projetos em diferentes cidades brasileiras.",
  formats: ["DJ set — curadoria e mixagem que conectam funk brasileiro e música eletrônica à energia da pista.", "Drag performance — figurino, maquiagem e presença cênica em apresentações autorais.", "Apresentação / host — condução de eventos, festas e experiências de marca."],
  highlights: [
    { title: "2018 / primeiros registros", description: "Participação em iniciativas culturais LGBTQIA+ em São Paulo, incluindo a Pós Parada LGBT+ da Universidade Anhembi Morumbi." },
    { title: "2019 / Haus of Xandon & CARAS", description: "Atuação coletiva na Haus of Xandon e participação na websérie documental Drag: A Arte da Resistência." },
    { title: "2023 / Carlos Capslock", description: "Uma das quatro artistas selecionadas para a sexta edição do Caps Drag Show, com registro na Revista Fórum." },
    { title: "2024 / Falas de Orgulho", description: "Participação na ativação da Globo durante a Parada do Orgulho de São Paulo. Registros fotográficos daquela edição também circularam na Reuters e na Associated Press." },
  ],
  venues: ["High", "Blue Space", "Loppen", "Volt Club", "Eupho", "Igrejinha"],
  events: ["Baile da Sasha", "Move Nite", "Minhoqueens", "Carlos Capslock", "HalloQueen", "Pop&Funk+", "Noitão da Dona Edite"],
  cities: ["São Paulo · SP", "Bauru · SP", "Vitória · ES", "Palmas · TO", "Rio de Janeiro · RJ", "Aracaju · SE", "Ribeirão Preto · SP", "Florianópolis · SC", "Pouso Alegre · MG"],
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
  designVersion: 6,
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
  whatsappLabel: "WhatsApp · (11) 98110-7495",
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
  if (![4, 5, 6].includes(content.designVersion ?? 0)) {
    content = { ...content, description: bioIntroduction, mother: "", motherUrl: "", location: "", backgroundVideo: defaultBio.backgroundVideo, backgroundPoster: defaultBio.backgroundPoster };
  }
  const kit = content.mediaKit ?? defaultMediaKit;
  return { ...content, designVersion: 6, mediaKit: content.designVersion === 6 ? kit : {
      ...kit, introduction: defaultMediaKit.introduction, formats: kit.formats ?? defaultMediaKit.formats, highlights: kit.highlights ?? defaultMediaKit.highlights,
      cities: Array.from(new Set([...kit.cities, ...defaultMediaKit.cities])),
    },
    whatsapp: content.whatsapp ?? defaultBio.whatsapp, whatsappLabel: (content.whatsappLabel ?? defaultBio.whatsappLabel)?.replace(/\+55\s*11/, "(11)"),
    socials: content.socials.some((social) => social.label.toLowerCase() === "whatsapp") ? content.socials : [...content.socials, { label: "WhatsApp", url: defaultBio.whatsapp! }],
  };
}
