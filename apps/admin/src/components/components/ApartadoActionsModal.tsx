import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import type { MetodoPagoConfig } from "@shared/api/configuracion.api";
import type {
  MetodoPago,
  ReembolsoApartadoModo,
} from "@shared/api/pedidos.api";
import { pedidosService, type Apartado } from "@admin/services/pedidos.service";
import CamposPago, { pideReferencia } from "./CamposPago";
import styles from "../../../styles/ApartadoActionModals.module.css";

export type AccionApartado = "abonar" | "liquidar" | "cancelar";

type Props = {
  accion: AccionApartado;
  apartado: Apartado;
  metodos: MetodoPagoConfig[];
  anticipoNoReembolsable: boolean;
  onClose: () => void;
  /** pagoId: movimiento con comprobante para imprimir, si hubo. */
  onHecho: (texto: string, pagoId?: string) => void;
};

const TEXTOS = {
  abonar: { titulo: "Registrar abono", boton: "Registrar abono" },
  liquidar: { titulo: "Liquidar apartado", boton: "Liquidar" },
  cancelar: { titulo: "Cancelar apartado", boton: "Cancelar apartado" },
};

const formatMoneda = (valor: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
    valor,
  );

export default function ApartadoActionsModal({
  accion,
  apartado,
  metodos,
  anticipoNoReembolsable,
  onClose,
  onHecho,
}: Props) {
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState(metodos[0]?.codigo ?? "");
  const [referencia, setReferencia] = useState("");
  const [motivo, setMotivo] = useState("");
  const [modo, setModo] = useState<ReembolsoApartadoModo>("NINGUNO");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const folio = `APT-${apartado.folio}`;
  const puedeReembolsar = !anticipoNoReembolsable && apartado.paid > 0;
  const montoNumero = Number(monto) || 0;
  const tope = accion === "cancelar" ? apartado.paid : apartado.remaining;
  const pideMonto =
    accion === "abonar" || (accion === "cancelar" && modo === "PARCIAL");
  const hayPago =
    accion === "abonar" ||
    (accion === "liquidar" && apartado.remaining > 0) ||
    (accion === "cancelar" && modo !== "NINGUNO");

  const listo =
    !guardando &&
    (!pideMonto || (montoNumero > 0 && montoNumero <= tope)) &&
    (!hayPago ||
      (Boolean(metodo) &&
        (!pideReferencia(metodos, metodo) || Boolean(referencia.trim())))) &&
    (accion !== "cancelar" || motivo.trim().length >= 3);

  async function ejecutar() {
    const metodoPago = hayPago ? (metodo as MetodoPago) : null;
    const referencia_externa = hayPago ? referencia.trim() || null : null;

    if (accion === "abonar") {
      const respuesta = await pedidosService.registrarAbono(apartado.id, {
        monto: montoNumero,
        metodo: metodo as MetodoPago,
        referencia_externa,
      });
      onHecho(`Abono registrado en ${folio}.`, respuesta.pago_generado?.id);
    } else if (accion === "liquidar") {
      const respuesta = await pedidosService.liquidar(apartado.id, {
        metodo: metodoPago,
        referencia_externa,
      });
      onHecho(
        `${folio} liquidado. Ya puedes entregar la mercancía.`,
        respuesta.pago_generado?.id,
      );
    } else {
      const respuesta = await pedidosService.cancelar(apartado.id, {
        motivo_cancelacion: motivo.trim(),
        reembolso: {
          modo,
          monto: modo === "PARCIAL" ? montoNumero : null,
          metodo: metodoPago,
          referencia_externa,
        },
      });
      onHecho(
        `${folio} cancelado. La mercancía vuelve a estar disponible.`,
        respuesta.reembolso_generado?.id,
      );
    }
  }

  async function confirmar() {
    if (!listo) return;

    try {
      setGuardando(true);
      setError(null);
      await ejecutar();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo completar la acción.",
      );
      setGuardando(false);
    }
  }

  return (
    <Dialog
      open
      onClose={guardando ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ className: styles.paper }}
    >
      <DialogTitle className={styles.dialogTitle}>
        <span className={styles.titleMain}>
          {TEXTOS[accion].titulo} {folio}
        </span>
      </DialogTitle>

      <DialogContent className={styles.content}>
        {error ? <Alert severity="error">{error}</Alert> : null}

        <div className={styles.infoBox}>
          <div className={styles.infoRow}>
            <span>Pagado</span>
            <strong>{formatMoneda(apartado.paid)}</strong>
          </div>
          <div className={styles.infoRow}>
            <span>{accion === "liquidar" ? "Por cobrar ahora" : "Saldo"}</span>
            <strong>{formatMoneda(apartado.remaining)}</strong>
          </div>
        </div>

        {accion === "cancelar" ? (
          <>
            <div>
              <Typography className={styles.fieldLabel}>Motivo</Typography>
              <TextField
                fullWidth
                multiline
                minRows={2}
                autoFocus
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                className={styles.textField}
                disabled={guardando}
                inputProps={{ "aria-label": "Motivo", maxLength: 500 }}
              />
            </div>

            {puedeReembolsar ? (
              <div>
                <Typography className={styles.fieldLabel}>
                  Dinero abonado
                </Typography>
                <Select
                  fullWidth
                  value={modo}
                  onChange={(event) =>
                    setModo(event.target.value as ReembolsoApartadoModo)
                  }
                  className={styles.select}
                  disabled={guardando}
                  inputProps={{ "aria-label": "Dinero abonado" }}
                >
                  <MenuItem value="NINGUNO">No devolver</MenuItem>
                  <MenuItem value="TOTAL">
                    Devolver todo ({formatMoneda(apartado.paid)})
                  </MenuItem>
                  <MenuItem value="PARCIAL">Devolver una parte</MenuItem>
                </Select>
              </div>
            ) : apartado.paid > 0 ? (
              <Alert severity="info">
                Los ajustes de la tienda indican que el dinero abonado no se
                devuelve.
              </Alert>
            ) : null}
          </>
        ) : null}

        {pideMonto ? (
          <div>
            <Typography className={styles.fieldLabel}>
              {accion === "abonar" ? "Monto del abono" : "Monto a devolver"}
            </Typography>
            <TextField
              fullWidth
              type="number"
              autoFocus={accion === "abonar"}
              placeholder="0.00"
              value={monto}
              onChange={(event) => setMonto(event.target.value)}
              className={styles.textField}
              disabled={guardando}
              error={montoNumero > tope}
              helperText={
                montoNumero > tope ? `El máximo es ${formatMoneda(tope)}.` : ""
              }
              inputProps={{ "aria-label": "Monto", min: 0.01, step: "0.01" }}
            />
          </div>
        ) : null}

        {hayPago ? (
          <CamposPago
            metodos={metodos}
            metodo={metodo}
            onMetodoChange={setMetodo}
            referencia={referencia}
            onReferenciaChange={setReferencia}
            disabled={guardando}
          />
        ) : null}
      </DialogContent>

      <DialogActions className={styles.actions}>
        <Button
          onClick={onClose}
          disabled={guardando}
          className={styles.cancelBtn}
        >
          Volver
        </Button>
        <Button
          variant={accion === "cancelar" ? "outlined" : "contained"}
          onClick={() => void confirmar()}
          disabled={!listo}
          className={
            accion === "cancelar" ? styles.dangerBtn : styles.primaryBtn
          }
        >
          {guardando ? "Guardando..." : TEXTOS[accion].boton}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
