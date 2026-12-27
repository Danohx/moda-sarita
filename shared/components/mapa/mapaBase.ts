import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./mapa.css";
import type { Punto, ZonaEntrega } from "../../utils/zonasEntrega";

/** Centro de Huejutla de Reyes, Hidalgo. */
const CENTRO: Punto = [21.1405, -98.4195];

/**
 * Mapa con OpenStreetMap: gratuito y sin clave, pero sus condiciones exigen
 * mostrar la atribución. Para cambiar de proveedor basta con esta función.
 */
export function crearMapa(contenedor: HTMLElement) {
  const mapa = L.map(contenedor, { center: CENTRO, zoom: 14 });
  mapa.attributionControl.setPrefix(false);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  }).addTo(mapa);

  // El mapa puede crearse antes de que su contenedor tenga el tamaño final.
  const observador = new ResizeObserver(() => mapa.invalidateSize());
  observador.observe(contenedor);
  mapa.on("unload", () => observador.disconnect());
  return mapa;
}

export function dibujarZona(zona: ZonaEntrega, etiqueta: string) {
  const texto = document.createElement("span");
  texto.textContent = etiqueta;
  return L.polygon(zona.poligono, {
    className: zona.activo ? "mapa-zona" : "mapa-zona mapa-zona--inactiva",
    interactive: false,
  }).bindTooltip(texto, { permanent: true, direction: "center", className: "mapa-etiqueta" });
}

export function encuadrar(mapa: L.Map, zonas: ZonaEntrega[]) {
  const puntos = zonas.flatMap((zona) => zona.poligono);
  if (puntos.length) mapa.fitBounds(L.latLngBounds(puntos), { padding: [24, 24], maxZoom: 16 });
}

export function marcador(punto: Punto, clase: string, tamano: number, titulo: string) {
  return L.marker(punto, {
    draggable: true,
    title: titulo,
    alt: titulo,
    icon: L.divIcon({ className: clase, iconSize: [tamano, tamano] }),
  });
}

export const aPunto = ({ lat, lng }: L.LatLng): Punto => [
  Number(lat.toFixed(6)),
  Number(lng.toFixed(6)),
];
