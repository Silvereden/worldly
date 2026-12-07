import type { Metadata } from "next";
import { App } from "@/components/App";

export const metadata: Metadata = { title: "Jouer en famille" };

// Le jeu en famille existant, déplacé tel quel (ARCHITECTURE §2.2). Ses données restent sur l'appareil.
export default function PlayPage() {
  return <App />;
}
