import { expect, it } from "vitest";
import { executerCompile as x, verifierCompile as v } from "./compile";
import { expliquer } from "../src/coeur/mentor";
const main = (c: string, i = "") => `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n${i}\nint main(void) {\n${c}\nreturn 0;\n}`;
const j = (c: string) => `import java.util.*;\nimport java.util.Scanner;\npublic class Main {\n public static void main(String[] a) {\n${c}\n }\n}`;
it("C : affiche, lit, prévient", async () => {
  expect(await x("c", main('int n; scanf("%d", &n); printf("%d é\\n", n * 2); int inutile;'), ["21"])).toMatchObject({ sortie: "42 é\n", erreur: null, attend: false, fuites: null, alertes: [{ ligne: 6 }] });
  expect(await x("c", main('int n; printf("n ? "); fflush(stdout); scanf("%d", &n);'))).toMatchObject({ sortie: "n ? ", attend: true });
});
it("C : repère les fautes de mémoire", async () => {
  expect((await x("c", main('char *p = malloc(10); p[0] = 65; printf("%c", p[0]);'))).fuites).toEqual([1, 10]);
  expect((await x("c", main("char *p = malloc(4); strcpy(p, \"abcdefgh\"); free(p);"))).erreur.type).toBe("Débordement");
  expect((await x("c", main("char *p = malloc(4); free(p); free(p);"))).erreur.type).toBe("DoubleFree");
  expect((await x("c", main('int t[3] = {1,2,3}, n; scanf("%d", &n); printf("%d", t[n]);'), ["7"])).erreur.type).toBe("OperationInterdite");
  expect((await x("c", main('printf("%d", f(1));', "int f(int n) { return n ? f(n + 1) + n : 0; }"))).erreur).toBeTruthy();
});
it("C : explique une erreur de compilation", async () => {
  const e = (await x("c", main('int x = 1 printf("%d", x);'))).erreur; expect(e).toMatchObject({ type: "Compilation", ligne: 6 }); expect(expliquer(e).constat).toContain("point-virgule");
  expect(expliquer((await x("c", main("truc = 3;"))).erreur).constat).toContain("truc"); expect((await x("c", main("f();", "void f(void);"))).erreur).toMatchObject({ type: "Liaison" });
});
it("C++ : bibliothèque standard", async () => {
  expect(await x("cpp", '#include <iostream>\n#include <map>\n#include <string>\nint main() { std::map<std::string, int> m; std::string s; std::cin >> s; m[s]++; for (auto &[k, n] : m) std::cout << k << n << std::endl; }', ["lumen"])).toMatchObject({ sortie: "lumen1\n", erreur: null });
});
it("Java : affiche, lit, échoue proprement", async () => {
  expect(await x("java", j('Scanner s = new Scanner(System.in); int n = s.nextInt(); s.nextLine(); System.out.println(s.nextLine() + n);'), ["3", "Île "])).toMatchObject({ sortie: "Île 3\n", erreur: null });
  expect(await x("java", j('System.out.print("? "); new Scanner(System.in).nextLine();'))).toMatchObject({ attend: true, sortie: "? " });
  expect((await x("java", j("int[] t = new int[2]; t[new Scanner(System.in).nextInt()] = 1; System.out.println(t[1]);"), ["5"])).erreur.type).toBe("ArrayIndexOutOfBoundsException");
  expect(expliquer((await x("java", j("int[] t = new int[2]; int k = 5; t[k] = 1;"))).erreur).constat).toMatch(/case/);
  const e = (await x("java", j("int x = 1\nint y;"))).erreur; expect(e).toMatchObject({ type: "Compilation", ligne: 5 }); expect(expliquer(e).constat).toContain("point-virgule");
  expect((await x("java", j("while (true) System.out.println(1);"))).erreur.type).toBe("TropDeSortie");
});
it("juge les règles et la sortie", async () => {
  const s = main('int n; scanf("%d", &n); char *p = malloc(4); // free(p)\nprintf("%d\\n", n);');
  const r = await v("c", s, [{ nom: "a", code: "3", entrees: ["3"] }, { nom: "b", code: "4", entrees: ["3"] }, { nom: "c", code: "=fuites", entrees: ["1"] }, { nom: "d", code: "~free\\( ## Rends la mémoire." }, { nom: "e", code: "!~malloc" }]);
  expect(r.map((y: any) => y.ok)).toEqual([true, false, false, false, false]); expect(r[1].message).toContain("j'attendais « 4 »"); expect(r[3].message).toBe("Rends la mémoire.");
});
