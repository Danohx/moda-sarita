import { lazy, Suspense, useState } from "react";
import { LocateFixed } from "lucide-react";
import { buscarZona, type Punto, type ZonaEntrega } from "@shared/utils/zonasEntrega";
import { formatMoney } from "@web/lib/formatters";
import styles from "./UbicacionDomicilio.module.css";

const MapaCasa = lazy(() => import("./MapaCasa"));

type Props = {
  zonas: ZonaEntrega[];
  punto: Punto | null;
  onPunto: (punto: Punto) => void;
};

/** Mapa para marcar el domicilio, con la zona y el costo que le corresponden. */
export function UbicacionDomicilio({ zonas, punto, onPunto }: Props) {
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState("");
  const zona = punto ? buscarZona(zonas, punto) : null;

  function usarMiUbicacion() {
    setAviso("");
    if (!navigator.geolocation) {
      setAviso("Tu navegador no permite ubicarte. Toca el mapa para marcar tu casa.");
      return;
    }
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBuscando(false);
        onPunto([Number(coords.latitude.toFixed(6)), Number(coords.longitude.toFixed(6))]);
      },
      () => {
        setBuscando(false);
        setAviso("No pudimos ubicarte. Toca el mapa para marcar tu casa.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className={styles.ubicacion}>
      <div className={styles.encabezado}>
        <p>Toca el mapa donde está tu casa. Puedes arrastrar el punto para ajustarlo.</p>
        <button type="button" onClick={usarMiUbicacion} disabled={buscando}>
          <LocateFixed size={17} />
          {buscando ? "Buscando..." : "Usar mi ubicación"}
        </button>
      </div>
      <Suspense fallback={<div className={styles.mapa} aria-busy="true" />}>
        <MapaCasa className={styles.mapa} zonas={zonas} punto={punto} onPunto={onPunto} />
      </Suspense>
      <p className={punto && !zona ? styles.fuera : styles.resultado} role="status">
        {aviso ||
          (!punto
            ? "Todavía no marcas tu domicilio."
            : zona
              ? `Sí entregamos ahí. Zona ${zona.nombre}: ${formatMoney(zona.costo_envio)} de envío.`
              : "Aún no entregamos ahí. Puedes recoger tu pedido en la tienda.")}
      </p>
    </div>
  );
}
