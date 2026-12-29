import { useEffect, useState } from "react";
import { configuracionApi } from "@shared/api/configuracion.api";
import { STORE_CONFIG } from "@web/config/store.config";

export type TiendaInfo = {
  telefono: string;
  telefonoHref: string;
  whatsappHref: string | null;
  email: string | null;
  direccion: string;
  mapaHref: string;
  horario: string | null;
  facebookUrl: string;
};

/** Usa los datos `tienda.*` de la configuración y, si están vacíos, los del código. */
function armar(params: Record<string, unknown>): TiendaInfo {
  const texto = (clave: string) => {
    const valor = params[`tienda.${clave}`];
    return typeof valor === "string" ? valor.trim() : "";
  };
  const redes = params["tienda.redes_sociales"] as { facebook?: unknown } | null | undefined;
  const facebook = typeof redes?.facebook === "string" ? redes.facebook.trim() : "";
  const direccion = texto("direccion") || STORE_CONFIG.address;
  const telefono = texto("telefono");
  const whatsapp = texto("whatsapp").replace(/\D/g, "");

  return {
    telefono: telefono || STORE_CONFIG.phoneDisplay,
    telefonoHref: `tel:${telefono ? telefono.replace(/[^\d+]/g, "") : STORE_CONFIG.phoneHref}`,
    // Un número mexicano de diez dígitos necesita la clave del país.
    whatsappHref: whatsapp ? `https://wa.me/${whatsapp.length === 10 ? `52${whatsapp}` : whatsapp}` : null,
    email: texto("email_contacto") || null,
    direccion,
    mapaHref: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}`,
    horario: texto("horario_atencion") || null,
    facebookUrl: /^https:\/\//.test(facebook) ? facebook : STORE_CONFIG.facebookUrl,
  };
}

const RESPALDO = armar({});
let consulta: Promise<TiendaInfo> | null = null;

function consultar() {
  consulta ??= configuracionApi
    .getParametrosTienda()
    .then(({ data }) => armar(Object.fromEntries((data ?? []).map((p) => [p.clave, p.valor]))))
    .catch(() => {
      consulta = null;
      return RESPALDO;
    });
  return consulta;
}

export function useTiendaInfo() {
  const [info, setInfo] = useState(RESPALDO);

  useEffect(() => {
    let active = true;
    void consultar().then((datos) => {
      if (active) setInfo(datos);
    });
    return () => {
      active = false;
    };
  }, []);

  return info;
}
