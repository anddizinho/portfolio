import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { siteUrl } from "../site-metadata";
import { bioIntroduction } from "../bio-data";

export const metadata: Metadata = {
  title: "Xandrielly Xandon",
  description: bioIntroduction,
  alternates: { canonical: "https://anddizinho.github.io/bio/" },
  openGraph: {
    title: "Xandrielly Xandon",
    description: bioIntroduction,
    url: "https://anddizinho.github.io/bio/",
    images: siteUrl("/sites/bio/cover-funk-x-tech-clear.png"),
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#f3f3f1", colorScheme: "light", viewportFit: "cover", width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
