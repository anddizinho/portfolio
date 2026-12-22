import type { Metadata, Viewport } from "next";
import ClassicBio from "../classic";

export const metadata: Metadata = {
  title: "Xandrielly Xandon — Bio completa",
  alternates: { canonical: "https://anddizinho.github.io/bio/completa/" },
};
export const viewport: Viewport = { themeColor: "#f3f3f1", colorScheme: "light", viewportFit: "cover" };

export default function Page() {
  return <ClassicBio />;
}
