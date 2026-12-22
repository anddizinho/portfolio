import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { sitePath } from "../site-path";
import { siteUrl } from "../site-metadata";
import { bioIntroduction } from "../bio-data";

export const metadata: Metadata = {
  title: "Xandrielly Xandon",
  description: bioIntroduction,
  icons: { icon: { url: sitePath("/sites/bio/sigil.svg"), type: "image/svg+xml" } },
  alternates: { canonical: "https://anddizinho.github.io/bio/" },
  openGraph: {
    title: "Xandrielly Xandon",
    description: bioIntroduction,
    url: "https://anddizinho.github.io/bio/",
    images: siteUrl("/sites/bio/cover-funk-x-tech-clear.png"),
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#01040c", colorScheme: "dark", viewportFit: "cover", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
