import { useEffect, useRef } from "react";
import { basicSetup } from "codemirror";
import { Compartment, EditorState, StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, keymap, type DecorationSet } from "@codemirror/view";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { sql } from "@codemirror/lang-sql";
import { tags as t } from "@lezer/highlight";

const couleurs = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword], color: "#ff9fb4" }, { tag: [t.string, t.special(t.string)], color: "#8fe3c2" }, { tag: [t.number, t.bool, t.null], color: "#ffd27a" },
  { tag: [t.comment], color: "#98a5d1", fontStyle: "italic" }, { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.tagName], color: "#8fd0f7" }, { tag: [t.className, t.attributeName, t.propertyName], color: "#cabdfb" },
]);
const theme = EditorView.theme({
  "&": { backgroundColor: "#12182e", color: "#eef1fb" }, ".cm-gutters": { backgroundColor: "#12182e", color: "#8492c4", border: "0" }, ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#ffffff0d" },
  ".cm-cursor": { borderLeftColor: "#f5b83d", borderLeftWidth: "2px" }, "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "#44528f !important" }, ".cm-tooltip": { backgroundColor: "#283260", border: "0" }, ".cm-matchingBracket": { backgroundColor: "#5160a3 !important" },
}, { dark: true });
const viser = StateEffect.define<number | null>();
const ligneActive = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(d, tr) {
    d = d.map(tr.changes);
    for (const e of tr.effects) if (e.is(viser)) d = e.value && e.value <= tr.state.doc.lines ? Decoration.set([Decoration.line({ class: "ligne-active" }).range(tr.state.doc.line(e.value).from)]) : Decoration.none;
    return d;
  },
  provide: (f) => EditorView.decorations.from(f),
});
const LANGUES: Record<string, () => any> = { python, js: javascript, html, sql, robot: python, c: cpp, cpp, java };

export default function Editeur({ code, langage, changer, lancer, ligne, fige, titre = "Éditeur de code" }: { code: string; langage: string; changer?: (c: string) => void; lancer?: () => void; ligne?: number | null; fige?: boolean; titre?: string }) {
  const hote = useRef<HTMLDivElement>(null), vue = useRef<EditorView>(null), rappels = useRef({ changer, lancer });
  rappels.current = { changer, lancer };
  const gel = useRef(new Compartment());
  useEffect(() => {
    const v = new EditorView({
      parent: hote.current!,
      state: EditorState.create({ doc: code, extensions: [
        keymap.of([{ key: "Mod-Enter", run: () => (rappels.current.lancer?.(), true) }, { key: "Tab", run: (x) => { x.dispatch(x.state.replaceSelection(langage === "html" || langage === "js" ? "  " : "    ")); return true; } }]),
        basicSetup, indentUnit.of(langage === "html" || langage === "js" ? "  " : "    "), LANGUES[langage]?.() ?? [], syntaxHighlighting(couleurs), theme, ligneActive, EditorView.lineWrapping,
        gel.current.of(EditorState.readOnly.of(!!fige)), EditorView.contentAttributes.of({ "aria-label": titre + ". Échap puis Tab pour en sortir." }),
        EditorView.domEventHandlers({ keydown: (e, x) => { if (e.key === "Escape") { x.contentDOM.blur(); hote.current?.focus(); } return false; } }),
        EditorView.updateListener.of((u) => { if (u.docChanged) rappels.current.changer?.(u.state.doc.toString()); }),
      ] }),
    });
    vue.current = v;
    return () => v.destroy();
  }, [langage]);
  useEffect(() => { const v = vue.current; if (v && v.state.doc.toString() !== code) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: code } }); }, [code]);
  useEffect(() => { vue.current?.dispatch({ effects: viser.of(ligne ?? null) }); }, [ligne]);
  useEffect(() => { vue.current?.dispatch({ effects: gel.current.reconfigure(EditorState.readOnly.of(!!fige)) }); }, [fige]);
  return <div className="editeur" ref={hote} tabIndex={-1} />;
}
