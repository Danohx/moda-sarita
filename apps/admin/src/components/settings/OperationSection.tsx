import type { ConfigParametro } from "@admin/services/configuracion.service";
import { ParametrosForm } from "./ParametrosForm";
import { TabPanel } from "./TabPanel";

type Props = {
  tabValue: number;
  parametros: ConfigParametro[];
  puedeEditar: boolean;
  onGuardado: (guardados: ConfigParametro[]) => void;
};

// Solo se listan los parámetros que la API aplica.
const GRUPOS = [
  {
    titulo: "Punto de venta",
    descripcion: "Qué se permite al cobrar en caja.",
    claves: [
      "pos.descuento_manual_maximo_percent",
      "pos.metodo_pago_default",
      "pos.permitir_descuentos_manuales",
      "pos.permitir_venta_sin_cliente",
      "pos.requerir_corte_abierto",
      "pos.permitir_cambio_efectivo",
      "pos.imprimir_ticket_al_finalizar",
    ],
  },
  {
    titulo: "Pedidos en línea",
    descripcion: "Cuánto se reserva la mercancía de un pedido sin pagar.",
    claves: ["ventas.horas_reserva_pedido_web"],
  },
  {
    titulo: "Apartados",
    descripcion: "Anticipo, plazo y vencimiento de los apartados nuevos.",
    claves: [
      "apartados.porcentaje_minimo_anticipo",
      "apartados.monto_minimo_anticipo",
      "apartados.dias_limite_default",
      "apartados.dias_aviso_vencimiento",
      "apartados.permitir_abonos",
      "apartados.solo_clientes_autorizados",
      "apartados.anticipo_no_reembolsable",
      "apartados.vencer_automaticamente",
      "apartados.politica",
    ],
  },
  {
    titulo: "Crédito: condiciones",
    descripcion: "Se aplican a los créditos nuevos. Los que ya existen conservan su calendario.",
    claves: [
      "credito.plazos_permitidos",
      "credito.frecuencias_permitidas",
      "credito.porcentaje_enganche_minimo",
      "credito.max_creditos_activos",
      "credito.permite_enganche_cero",
      "credito.permite_multiples_activos",
    ],
  },
  {
    titulo: "Crédito: pagos y atrasos",
    descripcion: "Cómo se reciben los abonos y cuándo se bloquea a una clienta con atraso.",
    claves: [
      "credito.dias_aviso_cuota",
      "credito.dias_gracia",
      "credito.dias_para_incumplimiento",
      "credito.permite_pagos_anticipados",
      "credito.permite_pago_multicuota",
      "credito.permite_pagos_parciales",
      "credito.bloquear_con_cuota_vencida",
      "credito.bloquear_con_mora",
      "credito.bloquear_con_incumplimiento",
    ],
  },
];

export function OperationSection({ tabValue, ...resto }: Props) {
  return (
    <TabPanel value={tabValue} index={8}>
      {GRUPOS.map((grupo) => (
        <ParametrosForm key={grupo.titulo} {...grupo} {...resto} />
      ))}
    </TabPanel>
  );
}
