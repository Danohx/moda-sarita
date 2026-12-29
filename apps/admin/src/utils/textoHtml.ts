const escapar = (texto: string) =>
  texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

/** Texto del editor a HTML: «## » es un subtítulo y «- » un punto de lista. */
export function textoAHtml(texto: string) {
  return texto
    .replaceAll("\r\n", "\n")
    .trim()
    .split(/\n{2,}|\n(?=## )|(?<=^## [^\n]*)\n/m)
    .filter((bloque) => bloque.trim())
    .map((bloque) => {
      const lineas = bloque.trim().split("\n");
      if (lineas[0].startsWith("## ")) return `<h2>${escapar(lineas[0].slice(3).trim())}</h2>`;

      let html = "";
      let parrafo: string[] = [];
      let lista: string[] = [];
      const cerrar = () => {
        if (parrafo.length) html += `<p>${parrafo.join("<br />")}</p>`;
        if (lista.length) html += `<ul>${lista.map((punto) => `<li>${punto}</li>`).join("")}</ul>`;
        parrafo = [];
        lista = [];
      };
      for (const linea of lineas) {
        const esPunto = linea.startsWith("- ");
        if (esPunto ? parrafo.length : lista.length) cerrar();
        if (esPunto) lista.push(escapar(linea.slice(2)));
        else parrafo.push(escapar(linea));
      }
      cerrar();
      return html;
    })
    .join("");
}

/** Para editar contenido guardado solo como HTML. */
export function htmlATexto(html: string) {
  const marcado = html
    .replaceAll("\\n", "\n") // las plantillas iniciales traen el salto escrito
    .replace(/<h[1-6][^>]*>/gi, "\n\n## ")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h[1-6]|ul|ol|div)>/gi, "\n\n");
  const texto = new DOMParser().parseFromString(marcado, "text/html").body.textContent ?? "";
  return texto.replace(/\n{3,}/g, "\n\n").trim();
}
