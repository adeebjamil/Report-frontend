"use client";

import { useState, FormEvent } from "react";
import { useRouter }           from "next/navigation";
import { Mail, Lock, AlertCircle, Loader2 } from "lucide-react";
import Image from "next/image";
import { useAuth } from "../../../lib/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email,    setEmail]   = useState("");
  const [password, setPass]    = useState("");
  const [error,    setError]   = useState("");
  const [loading,  setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message ?? "Invalid email or password");
      else setError(String(err ?? "Invalid email or password"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #F1F5F9 0%, #E2E8F0 100%)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24,
    }}>
      <div style={{
        background: "#FFFFFF", borderRadius: 18, padding: "44px 40px",
        width: "100%", maxWidth: 420,
        boxShadow: "0 8px 40px rgba(15,23,42,0.12), 0 1px 4px rgba(15,23,42,0.06)",
      }}>
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 28 }}>
          <Image src="/logo.png" alt="DevBrain Logo" width={80} height={80} style={{ objectFit: "contain" }} loading="eager" />
        </div>

        {/* Heading */}
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.03em", marginBottom: 4 }}>
          Welcome back
        </h1>
        <p style={{ fontSize: 14, color: "#64748B", marginBottom: 32 }}>
          Sign in to your engineering workspace
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Email */}
          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "#374151" }}>Email address</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1.5px solid #E2E8F0", borderRadius: 10, padding: "0 13px", background: "#F8FAFC" }}>
              <Mail size={14} color="#94A3B8" />
              <input
                type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com" required
                style={{ flex: 1, padding: "11px 0", background: "transparent", border: "none", fontSize: 14, color: "#0F172A", outline: "none" }}
              />
            </div>
          </label>

          {/* Password */}
          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "#374151" }}>Password</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1.5px solid #E2E8F0", borderRadius: 10, padding: "0 13px", background: "#F8FAFC" }}>
              <Lock size={14} color="#94A3B8" />
              <input
                type="password" value={password} onChange={(e) => setPass(e.target.value)}
                placeholder="Enter your password" required
                style={{ flex: 1, padding: "11px 0", background: "transparent", border: "none", fontSize: 14, color: "#0F172A", outline: "none" }}
              />
            </div>
          </label>

          {/* Error */}
          {error && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 13px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8 }}>
              <AlertCircle size={14} color="#DC2626" />
              <span style={{ fontSize: 13, color: "#DC2626" }}>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit" disabled={loading}
            style={{
              marginTop: 6, padding: "13px 0", borderRadius: 10, border: "none",
              cursor: loading ? "not-allowed" : "pointer",
              background: "linear-gradient(135deg, #2563EB, #7C3AED)",
              color: "#FFFFFF", fontWeight: 700, fontSize: 15,
              opacity: loading ? 0.75 : 1,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              boxShadow: "0 4px 14px rgba(37,99,235,0.35)",
              transition: "opacity 0.15s, box-shadow 0.15s",
            }}
          >
            {loading && <Loader2 size={16} style={{ animation: "spin 0.8s linear infinite" }} />}
            Sign In
          </button>
        </form>

        {/* Hint */}
        <div style={{
          marginTop: 28, padding: "14px 16px",
          background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10,
        }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: "#64748B", marginBottom: 6 }}>Demo Credentials</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {[
              { label: "Admin",    email: "admin@devbrain.com",  pass: "admin@2024" },
              { label: "Adeeb (Eng)", email: "adeeb@devbrain.com",  pass: "adeeb@2024" },
              { label: "Sarah (Eng)", email: "sarah@devbrain.com",  pass: "password123" },
              { label: "John (Eng)",  email: "john@devbrain.com",   pass: "password123" },
            ].map((c) => (
              <button
                key={c.email}
                onClick={() => { setEmail(c.email); setPass(c.pass); setError(""); }}
                style={{ display: "flex", justifyContent: "space-between", padding: "6px 10px", borderRadius: 7, background: "transparent", border: "1px solid #E2E8F0", cursor: "pointer", textAlign: "left" }}
              >
                <span style={{ fontSize: 12, fontWeight: 600, color: "#2563EB" }}>{c.label}</span>
                <span style={{ fontSize: 11.5, color: "#94A3B8", fontFamily: "monospace" }}>{c.email}</span>
              </button>
            ))}
          </div>
          <p style={{ fontSize: 11, color: "#CBD5E1", marginTop: 8 }}>Click a row to auto-fill credentials</p>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
