import {
  auditLogsApi,
  type AuditLogApi,
  type AuditLogsParams,
} from "../../../../shared/api/auditLogs.api";

export type AuditLog = {
  id: string;
  title: string;
  area: string;
  summary: string;
  responsible: string;
  createdAt: string;
  metadata: Record<string, unknown> | null;
  technical: boolean;
};

function humanize(value?: string | null) {
  if (!value) return "Sistema";

  return value
    .split(".")
    .at(-1)!
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function normalizeMetadata(metadata: AuditLogApi["metadata"]) {
  if (!metadata) return null;

  if (typeof metadata === "object" && !Array.isArray(metadata)) {
    return metadata as Record<string, unknown>;
  }

  return { value: metadata };
}

function isBusinessLog(log: AuditLogApi) {
  return String(log.descripcion || "").startsWith("Se ") || log.modulo.startsWith("configuracion.");
}

const AREAS: Record<string, string> = {
  "configuracion.parametros": "Ajustes",
  "configuracion.metodos_pago": "Métodos de pago",
  "contenido.contacto": "Mensajes de contacto",
  "contenido.faq": "Preguntas frecuentes",
  "contenido.paginas": "Páginas legales",
  "marketing.campanas": "Campañas",
  "marketing.cupones": "Cupones",
  "seguridad.empleados": "Empleados",
  "seguridad.sesiones": "Sesiones",
  "seguridad.permisos": "Permisos por rol",
  "seguridad.catalogo_permisos": "Catálogo de permisos",
  "ventas.pos": "Ventas",
  "ventas.corte_caja": "Corte de caja",
  "ventas.apartados": "Apartados",
  "ventas.pagos": "Pagos",
  "ventas.pedidos_estado": "Estado de pedidos",
  "clientes.sensible": "Datos de clientes",
  "clientes.creditos": "Créditos",
  "clientes.credito_cuotas": "Cuotas de crédito",
  "clientes.credito_aplicaciones_pago": "Abonos aplicados",
};

export const nombreArea = (modulo: string) => AREAS[modulo] ?? humanize(modulo);

const getArea = (log: AuditLogApi) => nombreArea(log.modulo);

const mostrarValor = (valor: unknown) => {
  if (valor === true) return "sí";
  if (valor === false) return "no";
  if (valor === "" || valor === null || valor === undefined) return "vacío";
  return typeof valor === "object" ? JSON.stringify(valor) : String(valor);
};

/** «Stock mínimo general: 5 → 25» */
function cambioDeAjuste(log: AuditLogApi) {
  if (log.modulo !== "configuracion.parametros") return null;
  const { nuevo, anterior } = (normalizeMetadata(log.metadata) ?? {}) as Record<
    string,
    Record<string, unknown> | undefined
  >;
  if (!nuevo?.nombre) return null;
  const antes = anterior ? `${mostrarValor(anterior.valor)} → ` : "";
  return `${nuevo.nombre}: ${antes}${mostrarValor(nuevo.valor)}`;
}

function getTitle(log: AuditLogApi) {
  if (log.modulo.startsWith("configuracion.")) return "Cambio de configuración";

  if (log.descripcion?.startsWith("Se ")) {
    return log.descripcion.replace(/^Se\s+/i, "").replace(/\.$/, "");
  }

  if (log.accion === "insert" || log.accion === "create") {
    return `${getArea(log)} creado`;
  }

  if (log.accion === "update") {
    return `${getArea(log)} actualizado`;
  }

  if (log.accion === "delete") {
    return `${getArea(log)} eliminado`;
  }

  return humanize(log.accion);
}

function getSummary(log: AuditLogApi) {
  const metadata = normalizeMetadata(log.metadata);

  if (log.modulo === "seguridad.empleados") {
    const email = String(metadata?.email || "un empleado");
    const role = metadata?.rol_nombre ? ` con rol ${metadata.rol_nombre}` : "";

    if (log.accion === "create") {
      return `Se registró la cuenta ${email}${role}.`;
    }

    if (log.accion === "activate") {
      return `Se reactivó el acceso de ${email}.`;
    }

    if (log.accion === "deactivate") {
      return `Se cerró el acceso de ${email}.`;
    }

    if (log.accion === "update") {
      return `Se actualizaron datos de ${email}.`;
    }
  }

  if (log.modulo === "seguridad.sesiones") {
    const count = Number(metadata?.sesiones_revocadas || 0);

    if (log.accion === "revoke_others") {
      return `Se cerraron ${count} sesiones abiertas en otros dispositivos.`;
    }

    return "Se cerró una sesión activa.";
  }

  return cambioDeAjuste(log) || log.descripcion || "Se registró una actividad en el sistema.";
}

function mapAuditLog(log: AuditLogApi): AuditLog {
  const technical = !isBusinessLog(log);

  return {
    id: String(log.id),
    title: getTitle(log),
    area: getArea(log),
    summary: getSummary(log),
    responsible: log.usuario_email || "Sistema",
    createdAt: log.created_at,
    metadata: normalizeMetadata(log.metadata),
    technical,
  };
}

export const auditLogsService = {
  async buscar(params: AuditLogsParams) {
    const response = await auditLogsApi.list(params);
    return { items: response.data.map(mapAuditLog), total: response.pagination.total };
  },

  async getModulos() {
    return (await auditLogsApi.modulos()).data;
  },
};
