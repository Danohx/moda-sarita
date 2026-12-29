import { useEffect, useState } from "react";
import styles from "../../../../styles/Marketing.module.css";
import { contarAudienciaMarketing, type ReglasSegmento as Reglas } from "../../../services/marketing.service";

type Props = { reglas: Reglas; onChange: (reglas: Reglas) => void };

const REGLAS_COMPRA = [
  { campo: "compro_en_dias", etiqueta: "Compró en los últimos (días)" },
  { campo: "sin_comprar_dias", etiqueta: "Sin comprar desde hace (días)" },
  { campo: "gasto_minimo", etiqueta: "Gasto total mínimo ($)" },
] as const;

/** Reglas de un segmento, con el número de personas que las cumplen hoy. */
export function ReglasSegmento({ reglas, onChange }: Props) {
  const [conteo, setConteo] = useState("Calculando…");

  useEffect(() => {
    let vigente = true;
    const espera = setTimeout(() => {
      contarAudienciaMarketing(reglas)
        .then((total) => {
          if (vigente) setConteo(total === 1 ? "1 persona las cumple hoy" : `${total} personas las cumplen hoy`);
        })
        .catch((error: unknown) => {
          if (vigente) setConteo(error instanceof Error ? error.message : "No se pudo calcular la audiencia.");
        });
    }, 400);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
  }, [reglas]);

  const cambiarNumero = (campo: keyof Reglas, valor: string) =>
    onChange({ ...reglas, [campo]: valor === "" ? null : Number(valor) });

  return (
    <fieldset className={styles.reglas}>
      <legend>Quién entra en el segmento</legend>
      <label className={styles.field}>
        <span>Compras</span>
        <select
          value={reglas.compras}
          onChange={(e) => {
            const compras = e.target.value as Reglas["compras"];
            onChange(
              compras === "SIN"
                ? { ...reglas, compras, compro_en_dias: null, sin_comprar_dias: null, gasto_minimo: null }
                : { ...reglas, compras },
            );
          }}
        >
          <option value="TODAS">Con o sin compras</option>
          <option value="CON">Ya compraron</option>
          <option value="SIN">Nunca han comprado</option>
        </select>
      </label>
      {reglas.compras !== "SIN" && (
        <div className={styles.threeCols}>
          {REGLAS_COMPRA.map(({ campo, etiqueta }) => (
            <label className={styles.field} key={campo}>
              <span>{etiqueta}</span>
              <input
                type="number"
                min="1"
                placeholder="—"
                value={reglas[campo] ?? ""}
                onChange={(e) => cambiarNumero(campo, e.target.value)}
              />
            </label>
          ))}
        </div>
      )}
      <label className={styles.field}>
        <span>Se suscribió en los últimos (días)</span>
        <input
          type="number"
          min="1"
          placeholder="—"
          value={reglas.alta_en_dias ?? ""}
          onChange={(e) => cambiarNumero("alta_en_dias", e.target.value)}
        />
      </label>
      <p className={styles.conteo} aria-live="polite">{conteo}</p>
    </fieldset>
  );
}
