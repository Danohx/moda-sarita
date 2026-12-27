/** Par [latitud, longitud]. */
export type Punto = [number, number];

export type ZonaEntrega = {
  id: string;
  nombre: string;
  costo_envio: number;
  poligono: Punto[];
  activo: boolean;
};

function contiene([lat, lng]: Punto, poligono: Punto[]) {
  let dentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [latA, lngA] = poligono[i];
    const [latB, lngB] = poligono[j];
    if (
      lngA > lng !== lngB > lng &&
      lat < ((latB - latA) * (lng - lngA)) / (lngB - lngA) + latA
    ) {
      dentro = !dentro;
    }
  }
  return dentro;
}

/**
 * Zona que cubre el punto; si se enciman varias, la más barata. Solo sirve para
 * mostrar el costo: la API lo vuelve a calcular al crear el pedido.
 */
export function buscarZona(zonas: ZonaEntrega[], punto: Punto): ZonaEntrega | null {
  return (
    zonas
      .filter((zona) => contiene(punto, zona.poligono))
      .sort((a, b) => a.costo_envio - b.costo_envio)[0] ?? null
  );
}
