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

type Props = {
  className: string;
  zonas: ZonaEntrega[];
  /** Puntos de la zona que se está dibujando; null si solo se consulta. */
  borrador: Punto[] | null;
  onBorrador: (puntos: Punto[]) => void;
};

export default function ZonasMapa({ className, zonas, borrador, onBorrador }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const encuadrado = useRef(false);

  useEffect(() => {
    if (!contenedor.current) return;
    const nuevo = crearMapa(contenedor.current);
    mapa.current = nuevo;
    return () => {
      nuevo.remove();
      mapa.current = null;
      encuadrado.current = false;
    };
  }, []);

  useEffect(() => {
    if (!mapa.current) return;
    const capa = L.layerGroup(
      zonas.map((zona) => dibujarZona(zona, `${zona.nombre} $${zona.costo_envio}`)),
    ).addTo(mapa.current);
    if (!encuadrado.current && zonas.length) {
      encuadrar(mapa.current, zonas);
      encuadrado.current = true;
    }
    return () => {
      capa.remove();
    };
  }, [zonas]);

  useEffect(() => {
    const actual = mapa.current;
    if (!actual || !borrador) return;

    const capa = L.layerGroup().addTo(actual);
    const figura = L.polygon(borrador, {
      className: "mapa-zona mapa-zona--borrador",
      interactive: false,
    }).addTo(capa);

    borrador.forEach((punto, indice) => {
      const mover = (nuevo: Punto) =>
        borrador.map((otro, i) => (i === indice ? nuevo : otro));
      marcador(punto, "mapa-vertice", 18, `Punto ${indice + 1}`)
        .on("drag", (evento) => figura.setLatLngs(mover(aPunto(evento.target.getLatLng()))))
        .on("dragend", (evento) => onBorrador(mover(aPunto(evento.target.getLatLng()))))
        .addTo(capa);
    });

    const agregar = (evento: L.LeafletMouseEvent) =>
      onBorrador([...borrador, aPunto(evento.latlng)]);
    actual.on("click", agregar);
    return () => {
      actual.off("click", agregar);
      capa.remove();
    };
  }, [borrador, onBorrador]);

  return (
    <div
      ref={contenedor}
      className={className}
      role="region"
      aria-label="Mapa de zonas de entrega"
    />
  );
}
