import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (
    contenedor: HTMLElement,
    opciones: {
      sitekey: string;
      language: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let carga: Promise<void> | null = null;

function cargar() {
  carga ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      carga = null;
      script.remove();
      reject(new Error("No se pudo cargar la verificación."));
    };
    document.head.append(script);
  });
  return carga;
}

type Props = { siteKey: string; onToken: (token: string | null) => void; onFallo: () => void };

/** Verificación de Cloudflare. Un token sirve una vez: cambia la `key` para pedir otro. */
export function Turnstile({ siteKey, onToken, onFallo }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let activo = true;
    let id: string | undefined;
    cargar()
      .then(() => {
        if (!activo || !contenedor.current || !window.turnstile) return;
        id = window.turnstile.render(contenedor.current, {
          sitekey: siteKey,
          language: "es",
          callback: onToken,
          "expired-callback": () => onToken(null),
          "error-callback": onFallo,
        });
      })
      .catch(() => {
        if (activo) onFallo();
      });
    return () => {
      activo = false;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, onToken, onFallo]);

  return <div ref={contenedor} />;
}
