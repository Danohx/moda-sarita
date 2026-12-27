import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { checkoutApi } from "@shared/api/checkout.api";
import { toApiError } from "@shared/api/errors";
import styles from "./PagoMercadoPago.module.css";

type Props = {
  pedidoId: string;
  /** La clienta ya eligió pagar en efectivo o por transferencia y falta su depósito. */
  conFicha?: boolean;
  onPagado: () => void;
};

export function PagoMercadoPago({ pedidoId, conFicha = false, onPagado }: Props) {
  const [abriendo, setAbriendo] = useState(false);
  const [error, setError] = useState("");

  async function pagar() {
    setAbriendo(true);
    setError("");
    try {
      const { data } = await checkoutApi.iniciarMercadoPago(pedidoId);
      if (data.checkout_url) {
        window.location.assign(data.checkout_url);
        return;
      }
      onPagado();
    } catch (cause) {
      setError(toApiError(cause, "No se pudo abrir el pago.").message);
    }
    setAbriendo(false);
  }

  return (
    <div className={styles.pago}>
      <p>
        {conFicha
          ? "Completa el depósito con los datos que te dio Mercado Pago. Tu pedido se confirmará en cuanto lo reciban."
          : "Tus prendas están apartadas mientras completas el pago. Puedes usar tarjeta, transferencia u OXXO."}
      </p>
      <button className="button button-primary" type="button" disabled={abriendo} onClick={() => void pagar()}>
        {abriendo && <LoaderCircle size={18} className="spin" />}
        {abriendo ? "Abriendo Mercado Pago..." : conFicha ? "Ver los datos de pago" : "Pagar con Mercado Pago"}
      </button>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
