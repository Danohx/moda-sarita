import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock3, MapPin, PackageCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toApiError } from "@shared/api/errors";
import { cuentaApi, type CuentaPedidoDetalle } from "@shared/api/cuenta.api";
import { checkoutApi } from "@shared/api/checkout.api";
import { PagoMercadoPago } from "@web/features/checkout/components/PagoMercadoPago";
import { formatMoney } from "@web/lib/formatters";
import styles from "./OrderConfirmationPage.module.css";

function esperaMercadoPago({ pedido }: CuentaPedidoDetalle) {
  return pedido.estado === "PENDIENTE" && pedido.metodo_pago_solicitado === "MERCADO_PAGO";
}

/** Al volver de Mercado Pago consulta el pago, por si su aviso aún no llega. */
async function cargarPedido(id: string) {
  const { data: pedido } = await cuentaApi.getPedidoById(id);
  if (!esperaMercadoPago(pedido)) return { pedido, estado: null };

  const pago = await checkoutApi.verificarMercadoPago(id).catch(() => null);
  return {
    pedido: pago?.data.pagado ? (await cuentaApi.getPedidoById(id)).data : pedido,
    estado: pago?.data.estado ?? null,
  };
}

export function OrderConfirmationPage() {
  const { orderId = "" } = useParams();
  const [data, setData] = useState<CuentaPedidoDetalle | null>(null);
  const [estadoPago, setEstadoPago] = useState<string | null>(null);
  const [error, setError] = useState("");

  const cargar = useCallback(
    () =>
      cargarPedido(orderId)
        .then(({ pedido, estado }) => {
          setEstadoPago(estado);
          setData(pedido);
        })
        .catch((cause) => setError(toApiError(cause, "No se pudo cargar el pedido.").message)),
    [orderId],
  );

  useEffect(() => { void cargar(); }, [cargar]);

  if (!data && !error) return <div className="route-loading"><span className="route-loading__spinner" /><p>Cargando confirmación...</p></div>;
  if (error || !data) return <section className={`${styles.page} container`}><div className={styles.card}><h1>No pudimos mostrar la confirmación</h1><p>{error}</p><Link className="button button-primary" to="/mi-cuenta/pedidos">Ver mis pedidos</Link></div></section>;

  const { pedido } = data;
  const faltaPagar = esperaMercadoPago(data);
  const enRevision = faltaPagar && estadoPago === "processing";
  const enganchePendiente = data.pagos.find(
    (pago) =>
      String(pago.concepto || "").toUpperCase() === "ENGANCHE_CREDITO" &&
      String(pago.estado || "").toUpperCase() === "PENDIENTE",
  );

  return (
    <main className={`${styles.page} container`}>
      <section className={styles.card}>
        <span className={`${styles.icon} ${faltaPagar ? styles.iconPending : ""}`}>{faltaPagar ? <Clock3 size={42} /> : <CheckCircle2 size={42} />}</span>
        <p className={styles.eyebrow}>{enganchePendiente ? "Crédito solicitado" : "Pedido recibido"}</p>
        <h1>{enRevision ? "Tu pago está en revisión" : faltaPagar ? "Falta pagar tu pedido" : enganchePendiente ? "Tu pedido quedó reservado" : "¡Gracias por tu compra!"}</h1>
        <p className={styles.intro}>Tu folio es <strong>#{pedido.folio}</strong>. Conserva este número para cualquier aclaración.</p>
        <div className={styles.statusGrid}>
          <div><Clock3 size={22} /><span><strong>Estado</strong>{pedido.estado}</span></div>
          <div><PackageCheck size={22} /><span><strong>Total actual</strong>{formatMoney(Number(pedido.total))}</span></div>
          <div><MapPin size={22} /><span><strong>Entrega</strong>{pedido.tipo_entrega === "RECOGER" ? "Recoger en tienda" : "Domicilio"}</span></div>
        </div>
        {enRevision && <div className={styles.notice}>Mercado Pago está revisando tu pago. No pagues de nuevo: tu pedido se confirmará en cuanto lo aprueben.</div>}
        {faltaPagar && !enRevision && <PagoMercadoPago pedidoId={pedido.id} conFicha={estadoPago === "action_required"} onPagado={() => void cargar()} />}
        {enganchePendiente && (
          <div className={styles.notice}>
            <strong>Enganche pendiente por transferencia: {formatMoney(Number(enganchePendiente.monto || 0))}.</strong>{" "}
            Usa la referencia <strong>{enganchePendiente.referencia_externa || `Pedido #${pedido.folio}`}</strong>.
            El crédito y sus cuotas se activarán cuando Moda Sarita confirme el depósito.
          </div>
        )}
        {!pedido.costo_envio_confirmado && <div className={styles.notice}>El costo de envío aún está pendiente. Moda Sarita actualizará el total antes de confirmar el pago.</div>}
        <div className={styles.actions}><Link className={`button ${faltaPagar && !enRevision ? "button-outline" : "button-primary"}`} to={`/mi-cuenta/pedidos/${pedido.id}`}>Ver detalle del pedido</Link><Link className="button button-outline" to="/catalogo">Seguir comprando</Link></div>
      </section>
    </main>
  );
}
