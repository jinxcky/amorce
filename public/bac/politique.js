// Page chargée dans une iframe « sandbox » : origine opaque, donc ni session, ni
// stockage, ni page parente. Cette politique ferme en plus tout accès au réseau,
// sauf aux fichiers du moteur d'exécution.
{
  const base = new URL("../", location.href).href;
  const m = document.createElement("meta");
  m.httpEquiv = "Content-Security-Policy";
  m.content = [
    "default-src 'none'",
    `script-src ${base} blob: 'unsafe-eval' 'unsafe-inline'`,
    `connect-src ${base}moteurs/ ${base}bac/`,
    "worker-src blob:", "style-src 'unsafe-inline'", "img-src data:", "form-action 'none'", "base-uri 'none'",
  ].join("; ");
  document.head.append(m);
}
