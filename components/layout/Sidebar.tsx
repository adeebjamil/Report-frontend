"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../../lib/auth-store";
import Avatar from "../ui/Avatar";
import {
  LayoutDashboard, FolderKanban, BrainCircuit,
  MessageSquare, Rocket, BarChart3, GitBranch,
  Settings, Zap, ChevronRight, ClipboardList,
  GitCommit, BookMarked, ShieldCheck, Users,
} from "lucide-react";

export default function Sidebar() {
  const pathname  = usePathname();
  const { user }  = useAuth();

  const navGroups = [
    {
      label: "Overview",
      items: [
        { href: "/dashboard",    label: "Dashboard",       icon: LayoutDashboard },
        { href: "/projects",     label: "Projects",        icon: FolderKanban },
        { href: "/analytics",    label: "Analytics",       icon: BarChart3 },
      ],
    },
    {
      label: "Engineering Memory",
      items: [
        { href: "/updates",      label: "Engineering Log", icon: ClipboardList, badge: "NEW" },
        { href: "/prompts",      label: "AI Prompts",      icon: BrainCircuit },
        { href: "/references",   label: "References",      icon: BookMarked },
        { href: "/meetings",     label: "Meetings",        icon: MessageSquare },
      ],
    },
    {
      label: "Version & DevOps",
      items: [
        { href: "/versions",     label: "Version History", icon: GitCommit },
        { href: "/deployments",  label: "Deployments",     icon: Rocket },
        { href: "/architecture", label: "Architecture",    icon: GitBranch },
      ],
    },
    {
      label: "Collaboration",
      items: [
        { href: "/connect",      label: "Connect",         icon: Users, badge: "Team" },
      ],
    },
    {
      label: "System",
      items: [
        ...(user?.role === "ADMIN" ? [{ href: "/admin", label: "Admin Panel", icon: ShieldCheck }] : []),
        { href: "/settings",     label: "Settings",        icon: Settings },
      ],
    },
  ];

  return (
    <aside style={{
      width: 240, height: "100vh",
      background: "#FFFFFF",
      borderRight: "1px solid #E2E8F0",
      display: "flex", flexDirection: "column",
      flexShrink: 0, position: "fixed", left: 0, top: 0, zIndex: 50,
    }}>
      {/* Brand */}
      <div style={{ padding: "14px 20px", borderBottom: "1px solid #E2E8F0", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <img src="/logo.png" alt="DevBrain Logo" style={{ height: 80, width: 80, objectFit: "contain" }} />
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "12px 10px", overflowY: "auto" }}>
        {navGroups.map((group) => (
          <div key={group.label} style={{ marginBottom: 22 }}>
            <div style={{
              fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
              color: "#94A3B8", textTransform: "uppercase",
              padding: "0 10px", marginBottom: 5,
            }}>
              {group.label}
            </div>
            {group.items.map((item) => {
              const Icon     = item.icon;
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link key={item.href} href={item.href}
                  style={{
                    display: "flex", alignItems: "center", gap: 9,
                    padding: "8px 10px", borderRadius: 8, marginBottom: 2,
                    textDecoration: "none", fontSize: 13, fontWeight: isActive ? 600 : 500,
                    color: isActive ? "#2563EB" : "#374151",
                    background: isActive ? "#EFF6FF" : "transparent",
                    transition: "background 0.15s, color 0.15s",
                  }}
                  onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "#F8FAFC"; }}
                  onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                  <Icon size={15} style={{ flexShrink: 0, opacity: isActive ? 1 : 0.7 }} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {(item as any).badge && (
                    <span style={{
                      fontSize: 9.5, fontWeight: 700, padding: "1px 6px", borderRadius: 99,
                      background: (item as any).badge === "NEW" ? "#DBEAFE" : (item as any).badge === "Admin" ? "#FEF3C7" : "#EDE9FE",
                      color: (item as any).badge === "NEW" ? "#2563EB" : (item as any).badge === "Admin" ? "#D97706" : "#7C3AED",
                    }}>
                      {(item as any).badge}
                    </span>
                  )}
                  {isActive && <ChevronRight size={12} style={{ opacity: 0.4 }} />}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User info at bottom */}
      <div style={{ padding: "12px 10px", borderTop: "1px solid #E2E8F0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px" }}>
          <Avatar name={user?.name} role={user?.role} size={30} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user?.name ?? "User"}
            </div>
            <div style={{ fontSize: 10.5, color: "#94A3B8" }}>{user?.role ?? "ENGINEER"}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
