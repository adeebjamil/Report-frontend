"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth }   from "../../lib/auth-store";
import Sidebar        from "../../components/layout/Sidebar";
import DynamicTopBar  from "../../components/layout/DynamicTopBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, hydrate } = useAuth();
  const router = useRouter();

  useEffect(() => { hydrate(); }, [hydrate]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace("/login");
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F1F5F9" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{
            width: 40, height: 40, borderRadius: "50%",
            border: "3px solid #E2E8F0", borderTopColor: "#2563EB",
            animation: "spin 0.8s linear infinite", margin: "0 auto 12px",
          }} />
          <p style={{ color: "#64748B", fontSize: 14 }}>Loading DevBrain…</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "#F1F5F9" }}>
      <Sidebar />
      {/* 240px = sidebar width */}
      <div style={{ marginLeft: 240, flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
        <DynamicTopBar />
        <main style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
