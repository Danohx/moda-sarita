import { useEffect, useRef } from "react";
import L from "leaflet";
import {
  aPunto,
  crearMapa,
  dibujarZona,
  encuadrar,
  marcador,
} from "@shared/components/mapa/mapaBase";
import type { Punto, ZonaEntrega } from "@shared/utils/zonasEntrega";
import { formatMoney } from "@web/lib/formatters";

type Props = {
  className: string;
  zonas: ZonaEntrega[];
  punto: Punto | null;
  onPunto: (punto: Punto) => void;
};

export default function MapaCasa({ className, zonas, punto, onPunto }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!contenedor.current) return;
    const nuevo = crearMapa(contenedor.current);
    zonas.forEach((zona) =>
      dibujarZona(zona, `${zona.nombre} ${formatMoney(zona.costo_envio)}`).addTo(nuevo),
    );
    encuadrar(nuevo, zonas);
    mapa.current = nuevo;
    return () => {
      nuevo.remove();
      mapa.current = null;
    };
  }, [zonas]);

  useEffect(() => {
    const actual = mapa.current;
    if (!actual) return;
    const marcar = (evento: L.LeafletMouseEvent) => onPunto(aPunto(evento.latlng));
    actual.on("click", marcar);
    return () => {
      actual.off("click", marcar);
    };
  }, [zonas, onPunto]);

  useEffect(() => {
    const actual = mapa.current;
    if (!actual || !punto) return;
    const casa = marcador(punto, "mapa-casa", 26, "Tu domicilio")
      .on("dragend", (evento) => onPunto(aPunto(evento.target.getLatLng())))
      .addTo(actual);
    if (!actual.getBounds().contains(punto)) actual.panTo(punto);
    return () => {
      casa.remove();
    };
  }, [zonas, punto, onPunto]);

  return (
    <div
      ref={contenedor}
      className={className}
      role="region"
      aria-label="Mapa para marcar tu domicilio"
    />
  );
}
