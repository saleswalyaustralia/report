"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Briefcase,
  Users,
  Crown,
} from "lucide-react";

const LOGO_URL = "/logo.webp";
const BG_IMAGE_URL = "/back.webp";

interface PortalLoginProps {
  portalType: "CLIENT" | "EMPLOYEE" | "ADMIN";
  clientName?: string;
}

export default function PortalLoginCard({ portalType, clientName }: PortalLoginProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Portal-specific dynamic copy & styling
  const config = {
    CLIENT: {
      badge: "Client Performance Portal",
      BadgeIcon: Briefcase,
      title: clientName ? `Welcome, ${clientName}` : "Welcome, Valued Partner",
      subtitle:
        "Access your weekly growth analytics, campaign milestones & approved reports",
      placeholder: "you@yourcompany.com",
      buttonText: "Access My Dashboard",
      redirectPath: "/client",
    },
    EMPLOYEE: {
      badge: "SalesWaly Team Workspace",
      BadgeIcon: Users,
      title: "Welcome Back, Specialist",
      subtitle:
        "Log in to submit your weekly department updates, metrics & project deliverables",
      placeholder: "team@saleswaly.com",
      buttonText: "Enter Team Workspace",
      redirectPath: "/employee",
    },
    ADMIN: {
      badge: "Executive Control Center",
      BadgeIcon: Crown,
      title: "Welcome Back, Admin",
      subtitle:
        "Review team reports, manage client accounts & publish weekly performance insights",
      placeholder: "admin@saleswaly.com",
      buttonText: "Launch Control Center",
      redirectPath: "/admin",
    },
  }[portalType];

  const BadgeIcon = config.BadgeIcon;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid email or password");
        setLoading(false);
        return;
      }

      // Role verification taake har koi apne portal se hi login kare
      if (data.role !== portalType) {
        await fetch("/api/auth/logout", { method: "POST" });
        setError(
          `This portal is only for ${portalType.toLowerCase()} accounts. Please use your designated login link.`
        );
        setLoading(false);
        return;
      }

      router.push(config.redirectPath);
    } catch {
      setError("Connection error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-cover bg-center bg-no-repeat relative overflow-hidden"
      style={{ backgroundImage: `url('${BG_IMAGE_URL}')` }}
    >
      {/* Light Frosted Overlay so 3D Orange & White Art Stays Vibrant */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/45 via-white/25 to-[#f47d1f]/15 backdrop-blur-[2px]" />

      {/* Main Executive White Card */}
      <div className="relative z-10 w-full max-w-[450px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_25px_70px_-15px_rgba(15,23,42,0.22),0_0_0_1px_rgba(255,255,255,0.8)] overflow-hidden">
        {/* Top Brand Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#f47d1f] via-[#ff9a44] to-[#f47d1f]" />

        <div className="p-8 sm:p-10">
          {/* Top Company Logo & Dynamic Header */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="mb-5 flex items-center justify-center">
              <img
                src={LOGO_URL}
                alt="SalesWaly Logo"
                className="h-12 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const fallback = document.getElementById("logo-fallback");
                  if (fallback) fallback.style.display = "flex";
                }}
              />
              <div
                id="logo-fallback"
                style={{ display: "none" }}
                className="items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900"
              >
                <span className="w-3 h-3 rounded-full bg-[#f47d1f]" />
                Sales<span className="text-[#f47d1f]">Waly</span>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#f47d1f]/10 border border-[#f47d1f]/20 text-[#f47d1f] text-[11px] font-bold tracking-wider uppercase mb-3">
              <BadgeIcon className="w-3.5 h-3.5" />
              {config.badge}
            </span>

            <h1 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight leading-tight">
              {config.title}
            </h1>
            <p className="text-slate-500 text-sm mt-2 max-w-sm leading-relaxed">
              {config.subtitle}
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                {portalType === "CLIENT" ? "Client Email" : "Work Email"}
              </label>
              <div className="relative group">
                <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-[#f47d1f] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={config.placeholder}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50/80 border border-slate-200/90 text-slate-900 placeholder-slate-400 text-sm font-medium transition-all focus:bg-white focus:outline-none focus:border-[#f47d1f] focus:ring-4 focus:ring-[#f47d1f]/12"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative group">
                <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-[#f47d1f] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-slate-50/80 border border-slate-200/90 text-slate-900 placeholder-slate-400 text-sm font-medium transition-all focus:bg-white focus:outline-none focus:border-[#f47d1f] focus:ring-4 focus:ring-[#f47d1f]/12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#f47d1f] transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-[#f47d1f] cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-600">
                  Keep me signed in
                </span>
              </label>

              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#f47d1f]" />
                Encrypted Access
              </span>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200/80 text-red-600 text-xs font-medium flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0 mt-1.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#f47d1f] to-[#e56b0d] hover:from-[#e56b0d] hover:to-[#d45f06] active:scale-[0.99] font-semibold text-sm text-white shadow-[0_10px_25px_-5px_rgba(244,125,31,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                "Verifying credentials..."
              ) : (
                <>
                  <span>{config.buttonText}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Subtle Role Switcher Links in Footer */}
          <div className="mt-7 pt-5 border-t border-slate-100 text-center space-y-2.5">
            <div className="flex items-center justify-center gap-3 text-[11px] font-semibold text-slate-500">
              <Link
                href="/"
                className={`hover:text-[#f47d1f] transition ${
                  portalType === "CLIENT" ? "text-[#f47d1f] underline" : ""
                }`}
              >
                Client Portal
              </Link>
              <span className="text-slate-300">•</span>
              <Link
                href="/login/employee"
                className={`hover:text-[#f47d1f] transition ${
                  portalType === "EMPLOYEE" ? "text-[#f47d1f] underline" : ""
                }`}
              >
                Team Login
              </Link>
              <span className="text-slate-300">•</span>
              <Link
                href="/login/admin"
                className={`hover:text-[#f47d1f] transition ${
                  portalType === "ADMIN" ? "text-[#f47d1f] underline" : ""
                }`}
              >
                Admin
              </Link>
            </div>

            <p className="text-[11px] font-medium text-slate-400">
              © 2026 SalesWaly Digital Agency • All rights reserved
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}