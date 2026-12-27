import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { ventasService } from "@admin/services/ventas.service";
import type {
  MovimientoCaja,
  TipoMovimientoCaja,
} from "@shared/api/ventas.api";
import styles from "../../../styles/MovimientosCaja.module.css";

const fmt = (value: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
    value,
  );

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });

type Props = {
  movimientos: MovimientoCaja[];
  efectivoEsperado: number;
  puedeRegistrar: boolean;
  onRegistrado: () => Promise<void>;
};

/** Efectivo que entra o sale del cajón sin ser una venta. */
export default function MovimientosCaja({
  movimientos,
  efectivoEsperado,
  puedeRegistrar,
  onRegistrado,
}: Props) {
  const [tipo, setTipo] = useState<TipoMovimientoCaja>("RETIRO");
  const [monto, setMonto] = useState("");
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const montoNumero = Number(monto);
  const excede = tipo === "RETIRO" && montoNumero > efectivoEsperado;
  const listo = montoNumero > 0 && motivo.trim().length >= 3 && !excede;

  async function registrar(event: React.FormEvent) {
    event.preventDefault();
    if (!listo) return;

    try {
      setGuardando(true);
      setError(null);
      await ventasService.registrarMovimientoCaja({
        tipo,
        monto: montoNumero,
        motivo: motivo.trim(),
      });
      setMonto("");
      setMotivo("");
      await onRegistrado();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el movimiento.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      {puedeRegistrar ? (
        <form
          className={styles.form}
          onSubmit={(event) => void registrar(event)}
        >
          <div className={styles.tipos} role="group" aria-label="Tipo">
            {(["RETIRO", "ENTRADA"] as const).map((opcion) => (
              <button
                key={opcion}
                type="button"
                aria-pressed={tipo === opcion}
                className={tipo === opcion ? styles.tipoActivo : styles.tipo}
                onClick={() => setTipo(opcion)}
              >
                {opcion === "RETIRO" ? "Retiro" : "Entrada"}
              </button>
            ))}
          </div>
          <label className={styles.campo}>
            <span>Monto</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={monto}
              onChange={(event) => setMonto(event.target.value)}
            />
          </label>
          <label className={`${styles.campo} ${styles.motivo}`}>
            <span>Motivo</span>
            <input
              type="text"
              maxLength={300}
              placeholder={
                tipo === "RETIRO" ? "Pago de paquetería" : "Cambio para la caja"
              }
              value={motivo}
              onChange={(event) => setMotivo(event.target.value)}
            />
          </label>
          <button
            type="submit"
            className={styles.guardar}
            disabled={!listo || guardando}
          >
            {guardando ? "Registrando..." : "Registrar"}
          </button>
          {excede || error ? (
            <p className={styles.error} role="alert">
              {excede
                ? `Solo hay ${fmt(efectivoEsperado)} esperados en caja.`
                : error}
            </p>
          ) : null}
        </form>
      ) : null}

      {movimientos.length === 0 ? (
        <p className={styles.vacio}>Sin entradas ni retiros en este turno.</p>
      ) : (
        <ul className={styles.lista}>
          {movimientos.map((movimiento) => {
            const retiro = movimiento.tipo === "RETIRO";
            return (
              <li key={movimiento.id}>
                {retiro ? (
                  <ArrowUpRight size={16} aria-hidden="true" />
                ) : (
                  <ArrowDownLeft size={16} aria-hidden="true" />
                )}
                <span>
                  {movimiento.motivo}
                  <small>
                    {retiro ? "Retiro" : "Entrada"}, {hora(movimiento.created_at)}
                  </small>
                </span>
                <strong className={retiro ? styles.sale : styles.entra}>
                  {retiro ? "-" : "+"}
                  {fmt(movimiento.monto)}
                </strong>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
