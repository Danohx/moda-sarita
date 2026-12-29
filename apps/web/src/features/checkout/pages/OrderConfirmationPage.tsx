import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock3, MapPin, PackageCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toApiError } from "@shared/api/errors";
import { cuentaApi, type CuentaPedidoDetalle } from "@shared/api/cuenta.api";
import { checkoutApi } from "@shared/api/checkout.api";
import { PagoMercadoPago } from "@web/features/checkout/components/PagoMercadoPago";
import { PagoTransferencia } from "@web/features/checkout/components/PagoTransferencia";
import { transferenciaPendiente } from "@web/features/checkout/lib/pagos";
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
  const transferencia = transferenciaPendiente(data);
  const enganchePendiente = String(transferencia?.concepto).toUpperCase() === "ENGANCHE_CREDITO";
  const pendiente = faltaPagar || Boolean(transferencia);

  return (
    <main className={`${styles.page} container`}>
      <section className={styles.card}>
        <span className={`${styles.icon} ${pendiente ? styles.iconPending : ""}`}>{pendiente ? <Clock3 size={42} /> : <CheckCircle2 size={42} />}</span>
        <p className={styles.eyebrow}>{enganchePendiente ? "Crédito solicitado" : "Pedido recibido"}</p>
        <h1>{enRevision ? "Tu pago está en revisión" : faltaPagar ? "Falta pagar tu pedido" : transferencia ? "Tus prendas están apartadas" : "¡Gracias por tu compra!"}</h1>
        <p className={styles.intro}>Tu folio es <strong>#{pedido.folio}</strong>. Te enviamos los datos a tu correo.</p>
        <div className={styles.statusGrid}>
          <div><Clock3 size={22} /><span><strong>Estado</strong>{pendiente ? "Pendiente de pago" : pedido.estado.charAt(0) + pedido.estado.slice(1).toLowerCase()}</span></div>
          <div><PackageCheck size={22} /><span><strong>Total actual</strong>{formatMoney(Number(pedido.total))}</span></div>
          <div><MapPin size={22} /><span><strong>Entrega</strong>{pedido.tipo_entrega === "RECOGER" ? "Recoger en tienda" : "Domicilio"}</span></div>
        </div>
        {enRevision && <div className={styles.notice}>Mercado Pago está revisando tu pago. No pagues de nuevo: tu pedido se confirmará en cuanto lo aprueben.</div>}
        {faltaPagar && !enRevision && <PagoMercadoPago pedidoId={pedido.id} conFicha={estadoPago === "action_required"} onPagado={() => void cargar()} />}
        {transferencia && (
          <PagoTransferencia pedidoId={pedido.id} pago={transferencia} fechaLimite={pedido.fecha_limite_pago} onAvisado={() => void cargar()} />
        )}
        {enganchePendiente && <div className={styles.notice}>Tu crédito y sus cuotas se activarán cuando la boutique confirme el depósito.</div>}
        {!pedido.costo_envio_confirmado && <div className={styles.notice}>El costo de envío aún está pendiente. Moda Sarita actualizará el total antes de confirmar el pago.</div>}
        <div className={styles.actions}><Link className={`button ${faltaPagar && !enRevision ? "button-outline" : "button-primary"}`} to={`/mi-cuenta/pedidos/${pedido.id}`}>Ver detalle del pedido</Link><Link className="button button-outline" to="/catalogo">Seguir comprando</Link></div>
      </section>
    </main>
  );
}
