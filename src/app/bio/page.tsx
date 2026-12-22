import { InteractiveBio } from "../bio-3d/interactive-bio";
import "../bio-3d/stage.css";

export const viewport = {initialScale:1, maximumScale:1, userScalable:false};

export default function Page() {
  return <InteractiveBio />;
}
