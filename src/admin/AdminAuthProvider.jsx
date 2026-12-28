import { useEffect, useState } from "react";
import { AdminAuthContext } from "./adminAuthContext";

const ADMIN_API_BASE = "/api/admin";

async function parseJsonSafe(response) {
  const raw = await response.text();
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function AdminAuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState(null);
  // Sent in X-CSRF-Token on every request that changes data.
  const [csrfToken, setCsrfToken] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function loadSession() {
      try {
        const response = await fetch(`${ADMIN_API_BASE}/session`, {
          method: "GET",
          credentials: "same-origin",
        });
        const data = await parseJsonSafe(response);

        if (!isActive) {
          return;
        }

        if (response.ok && data?.ok && data?.authenticated) {
          setIsAuthenticated(true);
          setAdminUser(data.user || null);
          setCsrfToken(data.csrfToken || "");
          return;
        }

        setIsAuthenticated(false);
        setAdminUser(null);
        setCsrfToken("");
      } catch {
        if (isActive) {
          setIsAuthenticated(false);
          setAdminUser(null);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    loadSession();
    return () => {
      isActive = false;
    };
  }, []);

  async function signIn(username, password, turnstileToken, code) {
    try {
      const response = await fetch("/api/entrar", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
          turnstileToken,
          code,
        }),
      });
      const data = await parseJsonSafe(response);

      if (response.ok && data?.role === "student") {
        return { ok: true, role: "student" };
      }

      if (response.ok && data?.ok && data?.authenticated) {
        setIsAuthenticated(true);
        setAdminUser(data.user || null);
        setCsrfToken(data.csrfToken || "");
        return { ok: true, role: "admin" };
      }

      setIsAuthenticated(false);
      setAdminUser(null);
      return {
        ok: false,
        error: data?.error || "LOGIN_INVALIDO",
      };
    } catch {
      setIsAuthenticated(false);
      setAdminUser(null);
      return { ok: false, error: "NETWORK_ERROR" };
    }
  }

  /** Entrance from the site's panel, with the ticket it created. Returns whether it worked. */
  async function signInWithTicket(ticket) {
    try {
      const response = await fetch(`${ADMIN_API_BASE}/acesso`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket }),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok || !data.authenticated) return false;
      setIsAuthenticated(true);
      setAdminUser(data.user || null);
      setCsrfToken(data.csrfToken || "");
      return true;
    } catch {
      return false;
    }
  }

  async function signOut() {
    try {
      await fetch(`${ADMIN_API_BASE}/logout`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "X-CSRF-Token": csrfToken },
      });
    } catch {
      // Limpa o estado local mesmo se o endpoint falhar.
    } finally {
      setIsAuthenticated(false);
      setAdminUser(null);
      setCsrfToken("");
    }
  }

  return (
    <AdminAuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        adminUser,
        csrfToken,
        signIn,
        signInWithTicket,
        signOut,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}
