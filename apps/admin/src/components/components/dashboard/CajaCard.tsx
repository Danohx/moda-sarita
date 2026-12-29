import { Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { DashboardCajaActual } from "@shared/api/dashboard.api";
import { formatFechaHora, formatMoney } from "@admin/utils/reportesFormat";
import styles from "../../../../styles/Dashboard.module.css";

type Props = { caja: DashboardCajaActual; esPropia: boolean };

export default function CajaCard({ caja, esPropia }: Props) {
  const navigate = useNavigate();

  if (!caja.abierta) {
    return (
      <div className={styles.cashCard}>
        <div className={styles.sectionHeader}>
          <h3>Caja actual</h3>
        </div>
        <div className={styles.emptyState}>
          <Wallet size={34} />
          <p>Sin caja abierta</p>
          <span>Abre una caja desde Corte de caja para empezar a cobrar.</span>
          <button
            type="button"
            className={styles.cardActionButton}
            onClick={() => navigate("/corte")}
          >
            Ir a corte de caja
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.cashCard}>
      <div className={styles.sectionHeader}>
        <h3>Caja actual</h3>
      </div>

      <div className={styles.cashStatusOpen}>
        {caja.cajasAbiertas > 1
          ? `${caja.cajasAbiertas} cajas abiertas`
          : "Caja abierta"}
      </div>

      <div className={styles.cashInfo}>
        <span>Responsable</span>
        <strong>{caja.usuarioNombre ?? "Sin responsable"}</strong>
      </div>

      <div className={styles.cashInfo}>
        <span>Inicio</span>
        <strong>{formatFechaHora(caja.inicioTurno)}</strong>
      </div>

      <div className={styles.cashTotal}>
        <span>Efectivo esperado en caja</span>
        <strong>{formatMoney(caja.efectivoEsperado)}</strong>
      </div>

      <div className={styles.cashBreakdown}>
        <span>Fondo inicial: {formatMoney(caja.fondoInicial)}</span>
        <span>Cobrado en el turno: {formatMoney(caja.totalCobrado)}</span>
        <span>Efectivo: {formatMoney(caja.totalEfectivo)}</span>
        <span>Tarjeta: {formatMoney(caja.totalTarjeta)}</span>
        <span>Transferencia: {formatMoney(caja.totalTransferencia)}</span>
      </div>

      {/* Corte de caja solo muestra la caja propia; la ajena, en su detalle. */}
      <button
        type="button"
        className={styles.cardActionButton}
        onClick={() =>
          navigate(esPropia ? "/corte" : `/corte/history/${caja.corteId}`)
        }
      >
        Ver corte de caja
      </button>
    </div>
  );
}
