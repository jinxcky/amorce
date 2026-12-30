// Archive ZIP sans compression : quelques lignes suffisent, donc pas de dépendance.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc = (o: Uint8Array) => { let c = 0xffffffff; for (const x of o) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zipper(fichiers: Record<string, string>): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), morceaux: Uint8Array[] = [], index: Uint8Array[] = []; let pos = 0;
  for (const [nom, texte] of Object.entries(fichiers)) {
    const n = enc.encode(nom), d = enc.encode(texte), c = crc(d);
    const tete = (central: boolean) => { const v = new DataView(new ArrayBuffer(central ? 46 : 30)); let i = 0; const p2 = (x: number) => { v.setUint16(i, x, true); i += 2; }, p4 = (x: number) => { v.setUint32(i, x, true); i += 4; };
      p4(central ? 0x02014b50 : 0x04034b50); if (central) p2(20); p2(20); p2(0x800); p2(0); p2(0); p2(0x5b21); p4(c); p4(d.length); p4(d.length); p2(n.length); p2(0); if (central) { p2(0); p2(0); p2(0); p4(0); p4(pos); } return new Uint8Array(v.buffer); };
    const l = tete(false); index.push(tete(true), n); morceaux.push(l, n, d); pos += l.length + n.length + d.length;
  }
  const taille = index.reduce((a, b) => a + b.length, 0), fin = new DataView(new ArrayBuffer(22)), nb = Object.keys(fichiers).length;
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, nb, true); fin.setUint16(10, nb, true); fin.setUint32(12, taille, true); fin.setUint32(16, pos, true);
  const tout = [...morceaux, ...index, new Uint8Array(fin.buffer)], r = new Uint8Array(tout.reduce((a, b) => a + b.length, 0)); let i = 0; for (const m of tout) { r.set(m, i); i += m.length; } return r;
}
export function telecharger(nom: string, contenu: BlobPart, type: string) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([contenu], { type })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
