import { useEffect, useImperativeHandle, useRef } from "react";
import { useSiteTheme } from "@borgonove/ui";
import { useText } from "./text";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
// Long enough for a visitor to solve an interactive challenge.
const TOKEN_TIMEOUT_MS = 60_000;

let scriptPromise;

// Added on demand: only the pages with the widget talk to Cloudflare.
function loadTurnstile() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      scriptPromise = undefined;
      script.remove();
      reject(new Error("Turnstile"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Cloudflare Turnstile widget. `ref.current.getToken()` resolves to the token
 * of one submission, waiting for the challenge if needed. It never rejects:
 * when the widget fails it resolves to "", and the server decides.
 */
export default function Turnstile({ ref }) {
  const { language } = useText();
  const theme = useSiteTheme();
  const containerRef = useRef(null);
  const widgetRef = useRef(null);
  // token: undefined while the challenge is not finished, "" when it failed.
  const stateRef = useRef({ token: undefined, waiting: null });

  useEffect(() => {
    if (!SITE_KEY) return undefined;
    const state = stateRef.current;
    let active = true;
    function finish(token) {
      state.token = token;
      state.waiting?.(token);
    }
    state.token = undefined;
    loadTurnstile()
      .then((turnstile) => {
        if (!active) return;
        widgetRef.current = turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          theme,
          language: language === "en" ? "en" : "pt-br",
          // "flexible" needs 300 px, more than the form has on a narrow phone.
          size: containerRef.current.clientWidth < 300 ? "compact" : "flexible",
          callback: finish,
          // The widget starts another challenge by itself.
          "expired-callback": () => {
            state.token = undefined;
          },
          "error-callback": () => {
            finish("");
            return true;
          },
        });
      })
      .catch(() => active && finish(""));
    return () => {
      active = false;
      if (widgetRef.current !== null) window.turnstile.remove(widgetRef.current);
      widgetRef.current = null;
    };
  }, [language, theme]);

  useImperativeHandle(ref, () => ({
    async getToken() {
      const state = stateRef.current;
      if (!SITE_KEY) return "";
      const token =
        state.token ??
        (await new Promise((resolve) => {
          const timer = setTimeout(() => state.waiting?.(""), TOKEN_TIMEOUT_MS);
          state.waiting = (value) => {
            clearTimeout(timer);
            state.waiting = null;
            resolve(value);
          };
        }));
      // Tokens are single use: prepares the next one.
      if (widgetRef.current !== null) {
        state.token = undefined;
        window.turnstile.reset(widgetRef.current);
      }
      return token;
    },
  }));

  // The height of the widget, so the button does not move when it loads.
  return SITE_KEY && <div ref={containerRef} data-testid="turnstile" className="min-h-[65px]" />;
}
