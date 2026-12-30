import { createRoot } from "react-dom/client";
import { App } from "./App";
import { demarrer } from "./coeur/etat";
import "./style.css";
// GitHub Pages ne permet pas d'interdire l'affichage dans une autre page par en-tête : on le refuse ici.
if (window.top !== window.self) document.body.textContent = "Amorce ne s'ouvre pas à l'intérieur d'un autre site.";
else { createRoot(document.getElementById("racine")!).render(<App />); void demarrer(); }
