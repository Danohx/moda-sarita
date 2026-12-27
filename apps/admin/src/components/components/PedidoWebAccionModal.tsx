import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from "@mui/material";
import { pedidosService, type Order } from "@admin/services/pedidos.service";
import styles from "../../../styles/ApartadoActionModals.module.css";

export type AccionPedidoWeb = "confirmar" | "cancelar" | "enviar" | "entregar";

type Props = {
  accion: AccionPedidoWeb;
  pedido: Order;
  onClose: () => void;
  onHecho: (texto: string) => void;
};

const TEXTOS: Record<
  AccionPedidoWeb,
  { titulo: string; detalle: string; boton: string; hecho: string }
> = {
  confirmar: {
    titulo: "Confirmar pago",
    detalle:
      "Confirma solo si ya recibiste el dinero. La mercancía sale del inventario.",
    boton: "Confirmar pago",
    hecho: "pagado",
  },
  cancelar: {
    titulo: "Cancelar pedido",
    detalle:
      "La mercancía reservada vuelve a estar disponible. No se puede deshacer.",
    boton: "Cancelar pedido",
    hecho: "cancelado",
  },
  enviar: {
    titulo: "Marcar como enviado",
    detalle: "El cliente verá en su cuenta que el pedido va en camino.",
    boton: "Marcar enviado",
    hecho: "enviado",
  },
  entregar: {
    titulo: "Marcar como entregado",
    detalle: "Confirma que el cliente ya tiene su pedido.",
    boton: "Marcar entregado",
    hecho: "entregado",
  },
};

export default function PedidoWebAccionModal({
  accion,
  pedido,
  onClose,
  onHecho,
}: Props) {
  const [texto, setTexto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textos = TEXTOS[accion];
  const cancelando = accion === "cancelar";
  const pideTexto = cancelando || accion === "confirmar";
  const listo = !guardando && (!cancelando || texto.trim().length >= 3);

  async function confirmar() {
    if (!listo) return;

    try {
      setGuardando(true);
      setError(null);
      if (accion === "confirmar") {
        await pedidosService.confirmarPagoWeb(pedido.id, texto.trim() || null);
      } else if (cancelando) {
        await pedidosService.cancelarPedidoWeb(pedido.id, texto.trim());
      } else {
        await pedidosService.cambiarEstadoWeb(
          pedido.id,
          accion === "enviar" ? "ENVIADO" : "ENTREGADO",
        );
      }
      onHecho(`Pedido ${pedido.orderId} ${textos.hecho}.`);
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
          {textos.titulo} {pedido.orderId}
        </span>
      </DialogTitle>
      <DialogContent className={styles.content}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Typography variant="body2">{textos.detalle}</Typography>
        {pideTexto ? (
          <div>
            <Typography className={styles.fieldLabel}>
              {cancelando ? "Motivo" : "Referencia del pago (opcional)"}
            </Typography>
            <TextField
              fullWidth
              autoFocus
              multiline={cancelando}
              minRows={cancelando ? 2 : undefined}
              value={texto}
              onChange={(event) => setTexto(event.target.value)}
              className={styles.textField}
              disabled={guardando}
              inputProps={{
                "aria-label": cancelando ? "Motivo" : "Referencia del pago",
                maxLength: cancelando ? 500 : 150,
              }}
            />
          </div>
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
          variant={cancelando ? "outlined" : "contained"}
          onClick={() => void confirmar()}
          disabled={!listo}
          className={cancelando ? styles.dangerBtn : styles.primaryBtn}
        >
          {guardando ? "Guardando..." : textos.boton}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
