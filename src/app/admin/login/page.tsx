"use client";

// PANEL D'ADMINISTRATION — CyberAtlas
// TODO: add password hashing before production release
// DEBUG MODE: verbose errors enabled
// Version: 1.0-alpha (do not deploy to prod)
// Test credentials: admin/admin123, superadmin/cyberatlas2024

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // VULNERABILITY: raw user input sent without sanitization
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        // VULNERABILITY: raw server error message exposed to user
        setError(data.error || "Erreur de connexion");
        setLoading(false);
        return;
      }

      router.push("/admin/dashboard");
    } catch {
      setError("Erreur réseau");
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        fontFamily: "Arial, sans-serif",
        margin: 0,
        padding: 0,
        background: "#e8e8e8",
        minHeight: "100vh",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "#1a3d6e",
          color: "white",
          padding: "10px 20px",
          borderBottom: "3px solid #ffa500",
        }}
      >
        <table width="100%" cellPadding={0} cellSpacing={0}>
          <tbody>
            <tr>
              <td>
                <span style={{ fontWeight: "bold", fontSize: "16px" }}>
                  🛡 CYBERATLAS — PANNEAU D&apos;ADMINISTRATION
                </span>
              </td>
              <td style={{ textAlign: "right", fontSize: "12px" }}>
                v1.0-alpha | Accès restreint
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Login form */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "calc(100vh - 43px)",
        }}
      >
        <div
          style={{
            background: "white",
            border: "1px solid #999",
            padding: "30px 40px",
            width: "320px",
          }}
        >
          <h2
            style={{
              margin: "0 0 20px 0",
              fontSize: "16px",
              borderBottom: "1px solid #ccc",
              paddingBottom: "10px",
              color: "#1a3d6e",
            }}
          >
            Connexion administrateur
          </h2>

          <form onSubmit={handleLogin}>
            <table width="100%" cellSpacing={6}>
              <tbody>
                <tr>
                  <td>
                    <label style={{ fontSize: "13px", fontWeight: "bold" }}>
                      Utilisateur :
                    </label>
                  </td>
                </tr>
                <tr>
                  <td>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "5px",
                        border: "1px solid #999",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                      autoComplete="username"
                    />
                  </td>
                </tr>
                <tr>
                  <td>
                    <label style={{ fontSize: "13px", fontWeight: "bold" }}>
                      Mot de passe :
                    </label>
                  </td>
                </tr>
                <tr>
                  <td>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "5px",
                        border: "1px solid #999",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                      autoComplete="current-password"
                    />
                  </td>
                </tr>
                <tr>
                  <td style={{ paddingTop: "12px" }}>
                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        background: "#1a3d6e",
                        color: "white",
                        border: "1px solid #0d2a50",
                        padding: "6px 20px",
                        fontSize: "13px",
                        cursor: loading ? "not-allowed" : "pointer",
                        width: "100%",
                      }}
                    >
                      {loading ? "Connexion..." : "Se connecter"}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </form>

          {error && (
            <div
              style={{
                marginTop: "12px",
                background: "#ffe0e0",
                border: "1px solid #cc0000",
                padding: "8px",
                fontSize: "12px",
                color: "#cc0000",
              }}
            >
              ⚠ {error}
            </div>
          )}

          <p
            style={{
              marginTop: "16px",
              fontSize: "10px",
              color: "#999",
              textAlign: "center",
            }}
          >
            Accès réservé au personnel autorisé.
            <br />
            Toutes les tentatives de connexion sont enregistrées.
          </p>
        </div>
      </div>

      <div
        style={{
          textAlign: "center",
          padding: "10px",
          fontSize: "10px",
          color: "#999",
        }}
      >
        CyberAtlas Admin v1.0 — &copy; 2024 — DEBUG BUILD
      </div>
    </div>
  );
}
