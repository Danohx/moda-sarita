import { useState } from "react";
import { Tag, X } from "lucide-react";
import type { CuponPOS } from "@shared/api/ventas.api";
import styles from "../../../styles/DescuentosVenta.module.css";

export type DescuentosVentaProps = {
  manual: number;
  maximo: number;
  maximoPercent: number;
  onManualChange: (monto: number) => void;
  cupon: CuponPOS | null;
  onAplicarCupon: (codigo: string) => Promise<void>;
  onQuitarCupon: () => void;
};

export default function DescuentosVenta({
  manual,
  maximo,
  maximoPercent,
  onManualChange,
  cupon,
  onAplicarCupon,
  onQuitarCupon,
}: DescuentosVentaProps) {
  const [codigo, setCodigo] = useState("");
  const [aplicando, setAplicando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const permiteManual = maximo > 0 && (!cupon || cupon.acumulable);

  async function aplicar() {
    if (!codigo.trim() || aplicando) return;

    try {
      setAplicando(true);
      setError(null);
      await onAplicarCupon(codigo.trim());
      setCodigo("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo validar el cupón.",
      );
    } finally {
      setAplicando(false);
    }
  }

  return (
    <div className={styles.grid}>
      <div className={styles.campo}>
        <label htmlFor="cupon-pos">Cupón</label>
        {cupon ? (
          <div className={styles.aplicado}>
            <Tag size={15} aria-hidden="true" />
            <span>{cupon.codigo}</span>
            <button
              type="button"
              aria-label={`Quitar cupón ${cupon.codigo}`}
              onClick={onQuitarCupon}
            >
              <X size={15} />
            </button>
          </div>
        ) : (
          <div className={styles.fila}>
            <input
              id="cupon-pos"
              value={codigo}
              placeholder="Código"
              autoComplete="off"
              onChange={(event) => {
                setCodigo(event.target.value.toUpperCase());
                setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") void aplicar();
              }}
            />
            <button
              type="button"
              disabled={!codigo.trim() || aplicando}
              onClick={() => void aplicar()}
            >
              {aplicando ? "Validando..." : "Aplicar"}
            </button>
          </div>
        )}
      </div>

      {permiteManual ? (
        <div className={styles.campo}>
          <label htmlFor="descuento-pos">
            Descuento en pesos (hasta {maximoPercent}%)
          </label>
          <input
            id="descuento-pos"
            type="number"
            min={0}
            max={maximo}
            step="0.01"
            placeholder="0.00"
            value={manual || ""}
            onChange={(event) =>
              onManualChange(
                Math.min(Math.max(Number(event.target.value) || 0, 0), maximo),
              )
            }
          />
        </div>
      ) : null}

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
