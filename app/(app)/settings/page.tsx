"use client";

import { useState } from "react";
import { useAuth } from "../../../lib/auth-store";
import { authApi } from "../../../lib/api";
import { User, Bell, Lock, Database, Palette, Globe, ChevronRight, Edit2, Save, X, Check, Loader2 } from "lucide-react";

export default function SettingsPage() {
  const { user, setUser } = useAuth();

  // Local interactive states
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(user?.name || "");
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameSuccess, setNameSuccess] = useState(false);

  // Password Modal states
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Preference switches (saved to localStorage so it behaves perfectly and stays persisted!)
  const [emailNotif, setEmailNotif] = useState(() => localStorage.getItem("settings_email_notif") !== "false");
  const [deployAlerts, setDeployAlerts] = useState(() => localStorage.getItem("settings_deploy_alerts") !== "false");
  const [bugReports, setBugReports] = useState(() => localStorage.getItem("settings_bug_reports") === "true");

  // Appearance states
  const [theme, setTheme] = useState(() => localStorage.getItem("settings_theme") || "Light");
  const [density, setDensity] = useState(() => localStorage.getItem("settings_density") || "Comfortable");
  const [font, setFont] = useState(() => localStorage.getItem("settings_font") || "System Default");

  // Handlers for preference toggles
  const handleToggle = (key: string, value: boolean, setter: (v: boolean) => void) => {
    setter(value);
    localStorage.setItem(key, String(value));
  };

  const handleSelectChange = (key: string, value: string, setter: (v: string) => void) => {
    setter(value);
    localStorage.setItem(key, value);
  };

  // Name Update Handler
  const handleSaveName = async () => {
    if (!newName.trim() || newName.trim() === user?.name) {
      setIsEditingName(false);
      return;
    }
    setIsSavingName(true);
    try {
      const response = await authApi.updateProfile({ name: newName.trim() });
      if (response.user) {
        setUser(response.user);
        setNameSuccess(true);
        setTimeout(() => setNameSuccess(false), 3000);
      }
      setIsEditingName(false);
    } catch (err) {
      console.error("Failed to update name:", err);
    } finally {
      setIsSavingName(false);
    }
  };

  // Password Update Handler
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setIsSavingPassword(true);
    try {
      await authApi.updateProfile({ password: newPassword });
      setPasswordSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setIsPasswordModalOpen(false);
        setPasswordSuccess(false);
      }, 2000);
    } catch (error: unknown) {
      setPasswordError(error instanceof Error ? error.message : "Failed to change password. Try again.");
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div style={{ padding: "28px 32px", maxWidth: 760, margin: "0 auto", position: "relative" }}>
      {/* Title Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--color-text-primary)", letterSpacing: "-0.03em" }}>Settings</h1>
        <p style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 4 }}>Manage your account, platform configuration, and preferences.</p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        
        {/* PROFILE SECTION */}
        <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", background: "var(--color-muted)", borderBottom: "1px solid var(--color-border)", display: "flex", alignItems: "center", gap: 8 }}>
            <User size={16} color="var(--color-primary)" />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-text-primary)" }}>Profile Information</span>
          </div>

          {/* Name Field (Interactive Inline Edit) */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid var(--color-border)" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Display Name</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {isEditingName ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: 6,
                      border: "1.5px solid var(--color-border)",
                      fontSize: 12.5,
                      outline: "none",
                      color: "var(--color-text-primary)",
                      width: 160
                    }}
                    autoFocus
                  />
                  <button
                    onClick={handleSaveName}
                    disabled={isSavingName}
                    style={{ padding: 6, borderRadius: 6, background: "var(--color-success, #10B981)", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center" }}
                  >
                    {isSavingName ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : <Save size={13} />}
                  </button>
                  <button
                    onClick={() => { setNewName(user?.name || ""); setIsEditingName(false); }}
                    style={{ padding: 6, borderRadius: 6, background: "var(--color-destructive)", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center" }}
                  >
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>{user?.name || "—"}</span>
                  {nameSuccess && (
                    <span style={{ fontSize: 11, color: "var(--color-success, #10B981)", display: "flex", alignItems: "center", gap: 2 }}>
                      <Check size={11} /> Saved
                    </span>
                  )}
                  <button
                    onClick={() => { setNewName(user?.name || ""); setIsEditingName(true); }}
                    style={{
                      padding: "4px 8px",
                      borderRadius: 6,
                      border: "1px solid var(--color-border)",
                      background: "var(--color-surface)",
                      color: "var(--color-text-primary)",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 4
                    }}
                  >
                    <Edit2 size={11} /> Edit
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Email (Static Read-Only) */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid var(--color-border)" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Email Address</span>
            <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>{user?.email || "—"}</span>
          </div>

          {/* Role (Static Read-Only) */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid var(--color-border)" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Role</span>
            <span style={{
              fontSize: 11,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 20,
              background: user?.role === "ADMIN" ? "#FEE2E2" : "#DBEAFE",
              color: user?.role === "ADMIN" ? "#EF4444" : "var(--color-primary)"
            }}>
              {user?.role || "—"}
            </span>
          </div>

          {/* Account ID (Static Read-Only) */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Account ID</span>
            <span style={{ fontSize: 11.5, color: "var(--color-text-muted)", fontFamily: "monospace" }}>{user?.id || "—"}</span>
          </div>
        </div>

        {/* SECURITY SECTION */}
        <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", background: "var(--color-muted)", borderBottom: "1px solid var(--color-border)", display: "flex", alignItems: "center", gap: 8 }}>
            <Lock size={16} color="var(--color-primary)" />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-text-primary)" }}>Security Credentials</span>
          </div>

          {/* Password (Interactive Modal) */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid var(--color-border)" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Password</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>••••••••••</span>
              <button
                onClick={() => setIsPasswordModalOpen(true)}
                style={{
                  padding: "4px 12px",
                  borderRadius: 7,
                  border: "1.5px solid var(--color-border)",
                  background: "var(--color-surface)",
                  color: "var(--color-text-primary)",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4
                }}
              >
                Change <ChevronRight size={11} />
              </button>
            </div>
          </div>

          {/* 2FA (Demo Mode) */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Two-Factor Auth (2FA)</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-destructive)" }}>Not Enabled</span>
          </div>
        </div>

        {/* NOTIFICATIONS SECTION */}
        <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", background: "var(--color-muted)", borderBottom: "1px solid var(--color-border)", display: "flex", alignItems: "center", gap: 8 }}>
            <Bell size={16} color="var(--color-primary)" />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-text-primary)" }}>Alert Preferences</span>
          </div>

          {/* Email Notifications */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid #F1F5F9" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Email Notifications</span>
            <div
              onClick={() => handleToggle("settings_email_notif", !emailNotif, setEmailNotif)}
              style={{
                width: 40,
                height: 22,
                borderRadius: 11,
                cursor: "pointer",
                background: emailNotif ? "var(--color-primary)" : "var(--color-border)",
                display: "flex",
                alignItems: "center",
                padding: "0 3px",
                justifyContent: emailNotif ? "flex-end" : "flex-start",
                transition: "background 0.2s"
              }}
            >
              <div style={{ width: 16, height: 16, borderRadius: "50%", background: "var(--color-surface)", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
            </div>
          </div>

          {/* Deployment Alerts */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid #F1F5F9" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Deployment Alerts</span>
            <div
              onClick={() => handleToggle("settings_deploy_alerts", !deployAlerts, setDeployAlerts)}
              style={{
                width: 40,
                height: 22,
                borderRadius: 11,
                cursor: "pointer",
                background: deployAlerts ? "var(--color-primary)" : "var(--color-border)",
                display: "flex",
                alignItems: "center",
                padding: "0 3px",
                justifyContent: deployAlerts ? "flex-end" : "flex-start",
                transition: "background 0.2s"
              }}
            >
              <div style={{ width: 16, height: 16, borderRadius: "50%", background: "var(--color-surface)", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
            </div>
          </div>

          {/* Bug Reports */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Bug Reports Alerts</span>
            <div
              onClick={() => handleToggle("settings_bug_reports", !bugReports, setBugReports)}
              style={{
                width: 40,
                height: 22,
                borderRadius: 11,
                cursor: "pointer",
                background: bugReports ? "var(--color-primary)" : "var(--color-border)",
                display: "flex",
                alignItems: "center",
                padding: "0 3px",
                justifyContent: bugReports ? "flex-end" : "flex-start",
                transition: "background 0.2s"
              }}
            >
              <div style={{ width: 16, height: 16, borderRadius: "50%", background: "var(--color-surface)", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
            </div>
          </div>
        </div>

        {/* APPEARANCE SECTION */}
        <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", background: "var(--color-muted)", borderBottom: "1px solid var(--color-border)", display: "flex", alignItems: "center", gap: 8 }}>
            <Palette size={16} color="var(--color-primary)" />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-text-primary)" }}>Appearance Preferences</span>
          </div>

          {/* Theme Dropdown */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid #F1F5F9" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Theme</span>
            <select
              value={theme}
              onChange={(e) => handleSelectChange("settings_theme", e.target.value, setTheme)}
              style={{
                padding: "4px 8px",
                borderRadius: 6,
                border: "1.5px solid var(--color-border)",
                fontSize: 12,
                fontWeight: 600,
                color: "var(--color-text-primary)",
                background: "var(--color-surface)",
                outline: "none"
              }}
            >
              <option value="Light">Light (Default)</option>
              <option value="Dark">Dark Mode</option>
              <option value="Dim">Dim</option>
            </select>
          </div>

          {/* Density Dropdown */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid #F1F5F9" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Density</span>
            <select
              value={density}
              onChange={(e) => handleSelectChange("settings_density", e.target.value, setDensity)}
              style={{
                padding: "4px 8px",
                borderRadius: 6,
                border: "1.5px solid var(--color-border)",
                fontSize: 12,
                fontWeight: 600,
                color: "var(--color-text-primary)",
                background: "var(--color-surface)",
                outline: "none"
              }}
            >
              <option value="Comfortable">Comfortable</option>
              <option value="Compact">Compact</option>
              <option value="Spacious">Spacious</option>
            </select>
          </div>

          {/* Font Select */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Font Style</span>
            <select
              value={font}
              onChange={(e) => handleSelectChange("settings_font", e.target.value, setFont)}
              style={{
                padding: "4px 8px",
                borderRadius: 6,
                border: "1.5px solid var(--color-border)",
                fontSize: 12,
                fontWeight: 600,
                color: "var(--color-text-primary)",
                background: "var(--color-surface)",
                outline: "none"
              }}
            >
              <option value="System Default">System Default</option>
              <option value="Inter">Inter</option>
              <option value="Fira Code">Fira Code (Mono)</option>
            </select>
          </div>
        </div>

        {/* PLATFORM SETUP SECTION */}
        <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", background: "var(--color-muted)", borderBottom: "1px solid var(--color-border)", display: "flex", alignItems: "center", gap: 8 }}>
            <Database size={16} color="var(--color-primary)" />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-text-primary)" }}>Platform Specs</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid #F1F5F9" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Database Type</span>
            <span style={{ fontSize: 12, color: "var(--color-text-muted)", fontFamily: "monospace" }}>SQLite (devbrain.db)</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid #F1F5F9" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>API URL Endpoint</span>
            <span style={{ fontSize: 11.5, color: "var(--color-text-muted)", fontFamily: "monospace" }}>
              {process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1"}
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid #F1F5F9" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Frontend Technology</span>
            <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>Next.js 15 + TypeScript</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-primary)", fontWeight: 500 }}>Backend Engine</span>
            <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>Express.js + Prisma ORM</span>
          </div>
        </div>

      </div>

      {/* Warning Box */}
      <div style={{ marginTop: 20, padding: 14, background: "#FEF3C7", border: "1px solid #FDE68A", borderRadius: 10, fontSize: 12.5, color: "#92400E" }}>
        <Globe size={13} style={{ display: "inline", marginRight: 6 }} />
        <strong>SQLite Dev Mode</strong> — Database is stored locally at <code style={{ fontFamily: "monospace", background: "#FDE68A", padding: "1px 4px", borderRadius: 3 }}>backend/database/devbrain.db</code>. To switch to PostgreSQL for production, update the Prisma schema provider.
      </div>

      {/* CHANGE PASSWORD MODAL */}
      {isPasswordModalOpen && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
        }}>
          <div style={{
            background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 16,
            width: "100%", maxWidth: 420, padding: 24, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-text-primary)" }}>Change Password</h3>
              <button
                onClick={() => { setIsPasswordModalOpen(false); setPasswordError(""); }}
                style={{ background: "transparent", border: "none", color: "var(--color-text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePassword} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--color-text-primary)", display: "block", marginBottom: 4 }}>New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  style={{
                    width: "100%", padding: "8px 12px", borderRadius: 8, border: "1.5px solid var(--color-border)",
                    fontSize: 13, outline: "none", color: "var(--color-text-primary)", background: "var(--color-surface)"
                  }}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--color-text-primary)", display: "block", marginBottom: 4 }}>Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type your password"
                  style={{
                    width: "100%", padding: "8px 12px", borderRadius: 8, border: "1.5px solid var(--color-border)",
                    fontSize: 13, outline: "none", color: "var(--color-text-primary)", background: "var(--color-surface)"
                  }}
                  required
                />
              </div>

              {passwordError && (
                <div style={{ fontSize: 12, color: "var(--color-destructive)", background: "#FEF2F2", padding: "8px 12px", borderRadius: 6 }}>
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div style={{ fontSize: 12, color: "var(--color-success, #10B981)", background: "#ECFDF5", padding: "8px 12px", borderRadius: 6, display: "flex", alignItems: "center", gap: 6 }}>
                  <Check size={14} /> Password changed successfully!
                </div>
              )}

              <div style={{ display: "flex", gap: 10, marginTop: 6, justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => { setIsPasswordModalOpen(false); setPasswordError(""); }}
                  style={{
                    padding: "8px 16px", borderRadius: 8, border: "1px solid var(--color-border)",
                    background: "var(--color-surface)", color: "var(--color-text-primary)", fontSize: 12.5, fontWeight: 600, cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  style={{
                    padding: "8px 16px", borderRadius: 8, border: "none",
                    background: "var(--color-primary)", color: "#fff", fontSize: 12.5, fontWeight: 600, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 6
                  }}
                >
                  {isSavingPassword && <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />}
                  Save Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
