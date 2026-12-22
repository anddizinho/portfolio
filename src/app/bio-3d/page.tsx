import type { Metadata, Viewport } from "next";
import { bioIntroduction } from "../bio-data";
import { siteUrl } from "../site-metadata";
import { InteractiveBio } from "./interactive-bio";
import "./stage.css";

export const metadata: Metadata = {
  title: "Xandrielly Xandon — DJ, performer e apresentadora",
  description: bioIntroduction,
  alternates: { canonical: "https://anddizinho.github.io/bio/" },
  openGraph: {
    title: "Xandrielly Xandon",
    description: bioIntroduction,
    images: siteUrl("/sites/bio/xandrielly.webp"),
  },
};

export const viewport: Viewport = { themeColor: "#01040c", colorScheme: "dark", initialScale:1, maximumScale:1, userScalable:false };

export default function Page() {
  return <InteractiveBio />;
}
