import type { ComponentType } from "react";
import { useEtat } from "../coeur/etat";
import { possede } from "../coeur/progression";
import { Titre, Verrou } from "../ui/communs";
import { Memoire, Montage, Processeur, Processus } from "../labos/machine";
import { Dns, Paquets, PareFeu } from "../labos/reseau";
import { Bloqueur, Chiffrement, Hameconnage, Intrusions, MotsDePasse } from "../labos/defense";
import { Arbre, Tri } from "../labos/algos";
import { EQUIPEMENTS } from "../contenu/monde";
export const SIMULATIONS: { id: string; titre: string; detail: string; zone: string; V: ComponentType; clef?: string }[] = [
  { id: "montage", titre: "Assembler un ordinateur", detail: "Des pièces, des symptômes, un bouton", zone: "La machine", V: Montage }, { id: "memoire", titre: "La mémoire", detail: "Transforme CHAT en CHUT, bit par bit", zone: "La machine", V: Memoire, clef: "ram" },
  { id: "processeur", titre: "Le processeur", detail: "Six ordres et un seul casier", zone: "La machine", V: Processeur, clef: "cpu" }, { id: "processus", titre: "Les processus", detail: "Quatre programmes, un seul cœur", zone: "La machine", V: Processus, clef: "cpu" },
  { id: "tri", titre: "Ranger vite", detail: "Le défi de Kilo", zone: "Les algorithmes", V: Tri }, { id: "arbre", titre: "L'arbre de recherche", detail: "Trois questions pour sept blocs", zone: "Les algorithmes", V: Arbre },
  { id: "paquets", titre: "Le voyage des paquets", detail: "Coupe des câbles, le message passe", zone: "Le réseau", V: Paquets, clef: "antenne" }, { id: "dns", titre: "L'annuaire du réseau", detail: "Qui connaît l'adresse du Phare ?", zone: "Le réseau", V: Dns, clef: "antenne" },
  { id: "pare-feu", titre: "Le pare-feu", detail: "Écris les règles d'entrée", zone: "La défense", V: PareFeu }, { id: "hameconnage", titre: "Vrai ou piège", detail: "Cinq messages à juger", zone: "La défense", V: Hameconnage }, { id: "bloqueur", titre: "Fabriquer un bloqueur de publicité", detail: "Un vrai moteur de filtrage", zone: "La défense", V: Bloqueur },
  { id: "chiffrement", titre: "Casser un code", detail: "Une lettre trahit les autres", zone: "La défense", V: Chiffrement, clef: "enigma" }, { id: "mots-de-passe", titre: "Le vol des mots de passe", detail: "À quoi sert le sel", zone: "La défense", V: MotsDePasse }, { id: "intrusions", titre: "Le radar", detail: "Repérer l'attaquant patient", zone: "La défense", V: Intrusions, clef: "radar" },
];
export function Laboratoire({ id }: { id?: string }) {
  const { carnet: c, profil } = useEtat(), s = SIMULATIONS.find((x) => x.id === id), ouvert = (k?: string) => !k || possede(c, k) || profil?.role === "parent";
  if (s) { const e = EQUIPEMENTS.find((x) => x.id === s.clef); if (!ouvert(s.clef)) return <><Titre>{s.titre}</Titre><p>Il te manque un équipement : <strong>{e!.nom}</strong>. {e!.comment}.</p><a className="bouton" href="#/laboratoire">Retour au laboratoire</a></>; return <s.V key={id} />; }
  return <><Titre sous="Des maquettes à manipuler. Chacune a un objectif, aucune ne peut casser.">Le laboratoire</Titre>{[...new Set(SIMULATIONS.map((x) => x.zone))].map((z) => <section key={z} style={{ marginBottom: 30 }}><h2>{z}</h2><div className="tuiles">{SIMULATIONS.filter((x) => x.zone === z).map((x) => ouvert(x.clef) ? <a key={x.id} className={"tuile" + (c["lab:" + x.id]?.fait ? " faite" : "")} href={"#/simulation/" + x.id}><h3>{x.titre}</h3><p>{x.detail}</p></a> : <div key={x.id} className="tuile fermee"><h3>{x.titre}</h3><p><Verrou>{EQUIPEMENTS.find((e) => e.id === x.clef)!.comment}</Verrou></p></div>)}</div></section>)}
    <section><h2>Le terrain du Phare</h2><div className="tuiles"><a className="tuile" href="#/terrain"><h3>Huit missions</h3><p>Un site fictif à attaquer, puis à réparer</p></a><a className="tuile" href="#/correctifs"><h3>L'atelier des correctifs</h3><p>Huit logiciels fictifs à mettre à jour et à réparer</p></a></div></section></>;
}
