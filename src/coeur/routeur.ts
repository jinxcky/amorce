import { useSyncExternalStore } from "react";
const ecouter = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
export const useChemin = () => useSyncExternalStore(ecouter, () => location.hash.replace(/^#\/?/, "") || "accueil").split("/");
export const aller = (h: string) => { location.hash = h; };
