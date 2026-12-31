// Personnages originaux, dessinés pixel par pixel (12 colonnes). Une lettre = une couleur.
import { memo } from "react";
import { PERSOS, type Perso } from "../contenu/monde";
const C: Record<string, string> = {
  k: "#12182e", w: "#ffffff", y: "#f5b83d", Y: "#c98a1f", g: "#9aa6cc", G: "#6b77a3", o: "#ff9f5a", d: "#4b5789", r: "#d9553f", R: "#a93b2b", s: "#f2c39b", S: "#d79c72", m: "#8c3b3b",
  c: "#7fe3ff", a: "#8a5a3c", A: "#6b4229", b: "#f0806a", l: "#3f8fd0", L: "#2b6aa6", n: "#7a4a2f", v: "#8672d2", V: "#5f4bb0", t: "#8c5a3a", T: "#6d4329", p: "#ff6f91", P: "#c74468",
  u: "#58d3a8", U: "#379c7c", e: "#dfe5f7", E: "#aab5da", h: "#2f2a4a", q: "#7ad06a", Q: "#4d9a45", x: "#e0905a", X: "#a9612f", j: "#ffe49a",
};
const GRILLES: Record<Perso, string> = {
  ohm: "..yyyyyyky..|.yyyyyyykyy.|.YYYYYYYYYY.|..gggggggg..|.gkkkkgkkkg.|.gkwwkgkokg.|.gkwwkgkkkg.|.gkkkkggggg.|.gGkGkGkGkg.|..gggggggg..|..dddyyddd..|.dddyyyyddd.",
  taxa: "...rrrrrr...|..rrrrrrrr..|.rykkyykkyr.|.rkcckkcckr.|.rssssssssr.|.rsksssskSr.|.rssssssssr.|.R.ssmmss.R.|....SSSS....|..aabbbbaa..|.aabbbbbbaa.|.AabbbbbbaA.",
  relais: "......j.....|...llllkl...|..llllllll..|.klLLLLLLlk.|.kltttttTlk.|.kltkttkTlk.|..ltttttTl..|..lttwwtTl..|...ttttt....|..llljjlll..|.lllljjllll.|.LllljjlllL.",
  vigie: "...vvvvvv...|..vvvvvvvv..|.vvhhhhhhvv.|.vhhsssshhv.|.vhsssssshv.|.vhskssckhv.|.vhsssssshv.|.vhhsmmshhv.|.vv.ssss.vv.|.vvvVjjVvvv.|vvvvVjjVvvvv|VvvvvVVvvvvV",
  kilo: "p..pp..pp...|.pppppppppp.|pppppppppppp|.ppPpppPppp.|.PsssssssSP.|.skksssskks.|.sskssssksS.|.ssssssssss.|..ssswwmss..|...ssssss...|..kkkppkkk..|.kkkkppkkkk.",
  puce: "............|..u......u..|..uu....uu..|.uuuuuuuuuu.|.uwwuuuuwwu.|.uwkuuuukwu.|.uuuuuuuuuu.|.uuukkkkuuu.|.UuuuuuuuuU.|..UUUUUUUU..|..uu....uu..|............",
  nul: "............|...eeeeee...|..eeeeeeee..|.eeeeeeeeee.|.ekkeeeekke.|.ekkeeeekke.|.eeeeeeeeee.|.eeeEEEEeee.|.ee.eeee.ee.|..e.e..eee..|......e..e..|...e........",
  nour: "...hhhhhh...|..hhhhhhhh..|.hhhhhhhhhh.|.hhtttttthh.|.htttttttth.|.htkttttkth.|.httttttTth.|.hhttwwtthh.|.hh.tttt.hh.|..yyyeeyyy..|.yyyyeeyyyy.|.YyyyeeyyyY.",
  boss0: "x.xxxx.xxx..|xxxXXXxxxxx.|.xkkkxXkkx..|.xkrkxxkrkx.|xxkkkxxkkkxx|.XxxxxxxxxX.|..xkxkxkxx..|.xxwxwxwxxx.|XxxkxkxkxxX.|.XXxxxxxXX..|xx.xx.xx.xx.|x..x...x..x.",
  boss1: "qq...qq...qq|qkq.qkkq.qkq|qqq.qqqq.qqq|.qq..qq..qq.|.Qqq.qq.qqQ.|..QqqqqqqQ..|.qqkkqqkkqq.|.qkrkqqkrkq.|.qqqqqqqqqq.|.QqwkwkwkqQ.|..QqqqqqqQ..|.QQ.QQQQ.QQ.",
  boss2: "...VVVVVV...|..VvvvvvvV..|.VvkkkkkkvV.|.VkkkkkkkkV.|.VkjjkkjjkV.|.VkkjkkjkkV.|.VkkkkkkkkV.|.VvkkkkkkvV.|VvvvkkkkvvvV|VvVvvvvvvVvV|V.VvvvvvvV.V|..V.V..V.V..",
  boss3: "...lL..Ll...|..llLLLLll..|.lleellllll.|.lekkllkkll.|.lkrkllkrkl.|.llkkllkkll.|.llllllllll.|.lLkkkkkkLl.|..LlkkkklL..|...cllllc...|..c..cc..c..|.c...c...c..",
  boss4: "..RRRRRRRR..|.RrrrrrrrrR.|RrwwwwkkkkrR|RrwwwwkkkkrR|RrwkkwkrrkrR|RrwkkwkrrkrR|RrwwwwkkkkrR|RrwmmmkwwkrR|.RrwwwkkkrR.|..RrwwkkrR..|...RrrrrR...|....RRRR....",
  boss5: "GGGGGGGGGGGG|GkkkkkkkkkkG|GkgkkkkkkgkG|GkkkjjjjkkkG|GkkjkkkkjkkG|GkkjkyykjkkG|GkkjkyykjkkG|GkkjkkkkjkkG|GkkkjjjjkkkG|GkgkkkkkkgkG|GkkkkkkkkkkG|GGGGGGGGGGGG",
  boss6: "..eeeeeeee..|.eeeeeeeeee.|eekkkeekkkee|eekckeekckee|eekkkeekkkee|eeeeeeeeeeee|eeeekkkkeeee|eeekeeeekeee|.eeeeeeeeee.|.EeeEeeEeeE.|..E.eE.Ee...|.....E..E...",
};
export const Sprite = memo(function Sprite({ qui, taille = 96, inverse = false }: { qui: Perso; taille?: number; inverse?: boolean }) {
  const lignes = GRILLES[qui].split("|"), r = [];
  for (let y = 0; y < lignes.length; y++) for (let x = 0; x < 12; ) {
    const c = lignes[y][x]; let n = 1;
    while (x + n < 12 && lignes[y][x + n] === c) n++;
    if (C[c]) r.push(<rect key={x + "-" + y} x={x} y={y} width={n + 0.02} height={1.02} fill={C[c]} />);
    x += n;
  }
  return <svg className="sprite" viewBox="0 0 12 12" width={taille} height={taille} shapeRendering="crispEdges" role="img" aria-label={PERSOS[qui].nom} style={inverse ? { transform: "scaleX(-1)" } : undefined}>{r}</svg>;
});
