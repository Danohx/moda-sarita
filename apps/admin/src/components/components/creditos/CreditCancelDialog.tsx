import { useEffect, useState } from "react";
import {
  Alert,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  TextField,
} from "@mui/material";
import type { CreditoResumen } from "@admin/types/credito.types";
import { configuracionService } from "@admin/services/configuracion.service";
import type { MetodoPagoConfig } from "@shared/api/configuracion.api";
import type { CancelarCreditoPayload } from "@shared/api/credito.api";
import CamposPago, { pideReferencia } from "../CamposPago";
import styles from "../../../../styles/CreditDialogs.module.css";

type Props = {
  open: boolean;
  credito: CreditoResumen | null;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (payload: CancelarCreditoPayload) => Promise<void>;
};

const fmt = (valor: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
    valor,
  );

export default function CreditCancelDialog({
  open,
  credito,
  loading = false,
  error,
  onClose,
  onSubmit,
}: Props) {
  const [motivo, setMotivo] = useState("");
  const [metodos, setMetodos] = useState<MetodoPagoConfig[]>([]);
  const [metodo, setMetodo] = useState("");
  const [referencia, setReferencia] = useState("");
  const [errorMetodos, setErrorMetodos] = useState<string | null>(null);

  const [reembolsar, setReembolsar] = useState(false);

  const pagado =
    Number(credito?.enganche || 0) +
    Number(credito?.monto_financiado || 0) -
    Number(credito?.saldo_pendiente || 0);
  const devuelve = reembolsar && pagado > 0;

  useEffect(() => {
    if (!open || !devuelve) return;
    configuracionService
      .getMetodosPagoPOS()
      .then((activos) => {
        const deDinero = activos.filter((item) => !item.es_credito);
        setMetodos(deDinero);
        setMetodo(deDinero[0]?.codigo ?? "");
      })
      .catch((err: Error) => setErrorMetodos(err.message));
  }, [open, devuelve]);

  const listo =
    !loading &&
    motivo.trim().length >= 5 &&
    (!devuelve ||
      (Boolean(metodo) &&
        (!pideReferencia(metodos, metodo) || Boolean(referencia.trim()))));

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Cancelar venta a crédito</DialogTitle>
      <DialogContent className={styles.content}>
        {error || errorMetodos ? (
          <Alert severity="error">{error ?? errorMetodos}</Alert>
        ) : null}
        <Alert severity="warning">
          La mercancía vuelve al inventario y el crédito queda cancelado. No se
          puede deshacer.
        </Alert>
        <TextField
          label="Motivo de cancelación"
          value={motivo}
          onChange={(event) => setMotivo(event.target.value)}
          multiline
          minRows={3}
          fullWidth
          disabled={loading}
        />
        {pagado > 0 ? (
          <div>
            <FormControlLabel
              control={
                <Checkbox
                  checked={reembolsar}
                  onChange={(event) => setReembolsar(event.target.checked)}
                  disabled={loading}
                  sx={{
                    "&.Mui-checked": { color: "var(--color-primary-vibrant-hover)" },
                  }}
                />
              }
              label={`Devolver lo pagado (${fmt(pagado)})`}
            />
            <p className={styles.nota}>
              {reembolsar
                ? "El enganche y los abonos salen como reembolso en tu corte de caja."
                : "La tienda conserva el enganche y los abonos."}
            </p>
          </div>
        ) : null}
        {devuelve && metodos.length > 0 ? (
          <CamposPago
            metodos={metodos}
            metodo={metodo}
            onMetodoChange={setMetodo}
            referencia={referencia}
            onReferenciaChange={setReferencia}
            disabled={loading}
          />
        ) : null}
      </DialogContent>
      <DialogActions>
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={onClose}
          disabled={loading}
        >
          Volver
        </button>
        <button
          type="button"
          className={styles.dangerButton}
          onClick={() =>
            void onSubmit({
              motivo: motivo.trim(),
              reembolsar: devuelve,
              reembolso: devuelve
                ? { metodo, referencia_externa: referencia.trim() || null }
                : undefined,
            })
          }
          disabled={!listo}
        >
          {loading ? "Cancelando..." : "Cancelar venta"}
        </button>
      </DialogActions>
    </Dialog>
  );
}
