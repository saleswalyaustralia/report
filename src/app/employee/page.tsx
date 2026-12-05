"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  UserCircle,
  Upload,
  CheckCircle2,
  Clock,
  AlertCircle,
  LogOut,
  CalendarDays,
  Building2,
  Layers,
  Send,
  Link as LinkIcon,
  Image as ImageIcon,
  X,
  Camera,
  FileSpreadsheet,
  Globe,
  Search,
  Megaphone,
  Share2,
  Sparkles,
  RefreshCw,
} from "lucide-react";

const LOGO_URL = "/logo.webp";

const ALL_SERVICES = [
  { id: "WEB_DEV", label: "Website Development", short: "Website", icon: Globe },
  { id: "SEO", label: "SEO & Rankings", short: "SEO", icon: Search },
  { id: "PAID_ADS", label: "Google & Meta Ads", short: "Ads", icon: Megaphone },
  { id: "SOCIAL_MEDIA", label: "Social Media", short: "Social Media", icon: Share2 },
];

const DEPT_FIELDS: Record<string, { key: string; label: string; placeholder: string }[]> = {
  WEB_DEV: [
    { key: "pagesBuilt", label: "Pages Built / Updated", placeholder: "e.g. 4" },
    { key: "bugsFixed", label: "Issues Resolved", placeholder: "e.g. 7" },
    { key: "speedScore", label: "Site Speed Score", placeholder: "e.g. 95/100" },
  ],
  SEO: [
    { key: "keywordsTop10", label: "Top 10 Google Rankings", placeholder: "e.g. 18" },
    { key: "organicClicks", label: "Organic Search Clicks", placeholder: "e.g. 1,420" },
    { key: "backlinksBuilt", label: "Authority Backlinks", placeholder: "e.g. 12" },
  ],
  PAID_ADS: [
    { key: "adSpend", label: "Total Ad Investment ($)", placeholder: "e.g. 1250" },
    { key: "leads", label: "Qualified Leads", placeholder: "e.g. 46" },
    { key: "cpl", label: "Cost Per Lead ($)", placeholder: "e.g. 27.17" },
  ],
  SOCIAL_MEDIA: [
    { key: "postsPublished", label: "Posts & Reels Published", placeholder: "e.g. 9" },
    { key: "reach", label: "Audience Reach", placeholder: "e.g. 14,500" },
    { key: "engagement", label: "Total Engagements", placeholder: "e.g. 890" },
  ],
};

// Automatically detects Day 1 (Monday) through Day 7 (Sunday) + Current Week of Month
function getCurrentScheduleInfo() {
  const now = new Date();
  const jsDay = now.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const dayIndex = jsDay === 0 ? 7 : jsDay; // Monday = 1 ... Sunday = 7
  const weekdayName = now.toLocaleDateString("en-US", { weekday: "long" });
  const formattedDate = now.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const monthYear = now.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
  const weekOfMonth = Math.ceil(now.getDate() / 7);

  return {
    dayLabel: `Day ${dayIndex}`,
    weekdayName,
    formattedDate,
    autoWeekNumber: weekOfMonth,
    autoWeekLabel: `Week ${weekOfMonth} - ${monthYear}`,
  };
}

export default function EmployeeDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [syncing, setSyncing] = useState(false);

  // Auto-detected Monday=Day 1 schedule
  const schedule = getCurrentScheduleInfo();

  // Top Navigation View
  const [viewMode, setViewMode] = useState<"WORKSPACE" | "ADD_CLIENT" | "PROFILE">("WORKSPACE");

  // Active Client Sheet Tab & Top Service Department Tab
  const [selectedClientId, setSelectedClientId] = useState("");
  const [activeServiceTab, setActiveServiceTab] = useState("WEB_DEV");
  const [weekNumber, setWeekNumber] = useState(schedule.autoWeekNumber);
  const [weekLabel, setWeekLabel] = useState(schedule.autoWeekLabel);

  // Daily Entry Form
  const [dayTaskInput, setDayTaskInput] = useState("");
  const [metrics, setMetrics] = useState<Record<string, string>>({});
  const [nextWeekPlan, setNextWeekPlan] = useState("");
  const [uploadedProofs, setUploadedProofs] = useState<string[]>([]);
  const [externalLinks, setExternalLinks] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  // Add Client Form State
  const [newClientName, setNewClientName] = useState("");
  const [newClientWebsite, setNewClientWebsite] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([
    "WEB_DEV",
    "SEO",
    "PAID_ADS",
    "SOCIAL_MEDIA",
  ]);
  const [savingClient, setSavingClient] = useState(false);

  // Employee Profile Form State
  const [profileName, setProfileName] = useState("");
  const [profileTitle, setProfileTitle] = useState("");
  const [profileAvatar, setProfileAvatar] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setSyncing(true);
      const res = await fetch("/api/reports", { cache: "no-store" });
      if (!res.ok) {
        router.push("/login/employee");
        return;
      }
      const data = await res.json();
      if (data.user.role !== "EMPLOYEE") {
        router.push("/login/employee");
        return;
      }

      setUser(data.user);
      setReports(data.reports);

      if (!silent) {
        setProfileName(data.user.name || "");
        setProfileTitle(data.user.jobTitle || "");
        setProfileAvatar(data.user.avatarUrl || "");
      }

      // Auto-select first assigned client if none selected yet
      if (data.user.assignedClients?.length > 0) {
        setSelectedClientId((prev) => {
          if (prev) return prev;
          const first = data.user.assignedClients[0];
          setActiveServiceTab(first.department || data.user.department || "WEB_DEV");
          return first.clientId;
        });
      } else if (!silent && data.user.department) {
        setActiveServiceTab(data.user.department);
      }

      if (!silent) setSyncing(false);
    },
    [router]
  );

  // Initial load + automatic background sync every 15s so Admin-assigned companies appear automatically
  useEffect(() => {
    loadData(false);
    const interval = setInterval(() => loadData(true), 15000);
    return () => clearInterval(interval);
  }, [loadData]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login/employee");
  };

  // Switch Bottom Client Sheet Tab
  const handleSelectClientTab = (clientObj: any) => {
    setSelectedClientId(clientObj.id);
    setViewMode("WORKSPACE");
    setDayTaskInput("");
    setUploadedProofs([]);
    setExternalLinks("");
    setMetrics({});
    setToastMsg("");

    // Switch to first active service of this client (or user's default department)
    const clientServices = clientObj.activeServices
      ? clientObj.activeServices.split(",")
      : [];
    if (clientServices.length > 0 && !clientServices.includes(activeServiceTab)) {
      setActiveServiceTab(
        clientServices.includes(user.department) ? user.department : clientServices[0]
      );
    }
  };

  // Switch Top Service Department Tab (Website, SEO, Ads, Social Media)
  const handleSelectServiceTab = (serviceId: string) => {
    setActiveServiceTab(serviceId);
    setDayTaskInput("");
    setMetrics({});
    setUploadedProofs([]);
    setExternalLinks("");
  };

  // Upload Proof Screenshot
  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingProof(true);

    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (res.ok) {
        const { url } = await res.json();
        setUploadedProofs((prev) => [...prev, url]);
      }
    }
    setUploadingProof(false);
  };

  // Upload Profile Photo
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);

    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (res.ok) {
      const { url } = await res.json();
      setProfileAvatar(url);
    }
    setUploadingAvatar(false);
  };

  // Submit Today's Task under Active Client & Active Service Tab
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId || !dayTaskInput.trim()) {
      setToastMsg(`⚠️ Please enter your completed work for ${schedule.dayLabel}.`);
      return;
    }

    setSubmitting(true);
    setToastMsg("");

    const combinedProofLinks = [...uploadedProofs, externalLinks.trim()]
      .filter(Boolean)
      .join("\n");

    const cleanedMetrics: Record<string, string> = {};
    Object.entries(metrics).forEach(([k, v]) => {
      if (v && v.trim()) cleanedMetrics[k] = v.trim();
    });

    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "EMPLOYEE_SUBMIT",
        clientId: selectedClientId,
        weekNumber,
        weekLabel,
        department: activeServiceTab,
        metricsJson: cleanedMetrics,
        workDone: `${schedule.dayLabel} (${schedule.weekdayName}): ${dayTaskInput.trim()}`,
        nextWeekPlan,
        proofLinks: combinedProofLinks,
      }),
    });

    if (res.ok) {
      setToastMsg(
        `✅ ${schedule.dayLabel} (${schedule.weekdayName}) update saved under ${activeServiceTab.replace("_", " ")}!`
      );
      setDayTaskInput("");
      setUploadedProofs([]);
      setExternalLinks("");
      setMetrics({});
      await loadData(true);
    } else {
      const errData = await res.json().catch(() => ({}));
      setToastMsg(`❌ ${errData.error || "Failed to submit report. Please try again."}`);
    }
    setSubmitting(false);
  };

  // Add New Client & Services
  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim() || selectedServices.length === 0) return;
    setSavingClient(true);

    const res = await fetch("/api/employee/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "ADD_CLIENT",
        name: newClientName.trim(),
        website: newClientWebsite.trim(),
        activeServices: selectedServices.join(","),
        assignDepartments: selectedServices,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      setNewClientName("");
      setNewClientWebsite("");
      await loadData(true);
      setSelectedClientId(data.client.id);
      setActiveServiceTab(selectedServices[0]);
      setViewMode("WORKSPACE");
      setToastMsg(`✅ Client "${data.client.name}" added to your bottom sheet tabs!`);
    }
    setSavingClient(false);
  };

  // Save Employee Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await fetch("/api/employee/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "UPDATE_PROFILE",
        name: profileName,
        jobTitle: profileTitle,
        avatarUrl: profileAvatar,
      }),
    });
    if (res.ok) {
      await loadData(true);
      setToastMsg("✅ Profile updated! Visible on your workspace & Admin review panel.");
    }
    setSavingProfile(false);
  };

  const toggleService = (serviceId: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId) ? prev.filter((s) => s !== serviceId) : [...prev, serviceId]
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#f47d1f] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Deduplicate assigned clients for Bottom Google Sheets Tabs
  const uniqueClientsMap = new Map<string, any>();
  user.assignedClients?.forEach((a: any) => {
    if (!uniqueClientsMap.has(a.clientId)) {
      uniqueClientsMap.set(a.clientId, a.client);
    }
  });
  const myClients = Array.from(uniqueClientsMap.values());
  const activeClientObj = myClients.find((c) => c.id === selectedClientId);

  // Filter service tabs based on active client's services
  const clientServiceIds = activeClientObj?.activeServices
    ? activeClientObj.activeServices.split(",")
    : ALL_SERVICES.map((s) => s.id);

  const visibleServiceTabs = ALL_SERVICES.filter((s) =>
    clientServiceIds.includes(s.id)
  );

  const deptFields = DEPT_FIELDS[activeServiceTab] || [];

  // Filter reports for the selected Client AND selected Service Tab
  const clientReports = reports.filter((r) => r.clientId === selectedClientId);
  const activeServiceSections = clientReports
    .map((rep) => {
      const sec = rep.sections.find((s: any) => s.department === activeServiceTab);
      return sec ? { ...sec, weekLabel: rep.weekLabel, weekNumber: rep.weekNumber } : null;
    })
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-900 pb-20">
      {/* Top Executive Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="h-1 w-full bg-gradient-to-r from-[#f47d1f] via-[#ff9a44] to-[#f47d1f]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Left: Brand + Specialist Profile */}
          <div className="flex items-center gap-4">
            <img
              src={LOGO_URL}
              alt="SalesWaly"
              className="h-8 w-auto object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div className="h-7 w-[1px] bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-3">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-9 h-9 rounded-full object-cover border-2 border-[#f47d1f]/40"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#f47d1f]/10 text-[#f47d1f] font-extrabold text-sm flex items-center justify-center border border-[#f47d1f]/20">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#f47d1f]">
                    SalesWaly Specialist Hub
                  </span>
                </div>
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                  {user.name}
                  {user.jobTitle && (
                    <span className="text-xs font-medium text-slate-500 ml-2">
                      • {user.jobTitle}
                    </span>
                  )}
                </h1>
              </div>
            </div>
          </div>

          {/* Right: Auto-Detected Day Pill + Mode Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Live Auto-Detected Day Indicator */}
            <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-orange-50 border border-orange-200/80 text-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#f47d1f]" />
              <span className="font-extrabold text-[#f47d1f]">{schedule.dayLabel}</span>
              <span className="text-slate-400">•</span>
              <span className="font-semibold text-slate-700">
                {schedule.weekdayName}, {schedule.formattedDate}
              </span>
            </div>

            <button
              onClick={() => {
                setViewMode("WORKSPACE");
                setToastMsg("");
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                viewMode === "WORKSPACE"
                  ? "bg-[#f47d1f] text-white shadow-sm shadow-[#f47d1f]/25"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-700"
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </button>

            <button
              onClick={() => {
                setViewMode("ADD_CLIENT");
                setToastMsg("");
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                viewMode === "ADD_CLIENT"
                  ? "bg-[#f47d1f] text-white shadow-sm shadow-[#f47d1f]/25"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-700"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Client</span>
            </button>

            <button
              onClick={() => {
                setViewMode("PROFILE");
                setToastMsg("");
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                viewMode === "PROFILE"
                  ? "bg-[#f47d1f] text-white shadow-sm shadow-[#f47d1f]/25"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-700"
              }`}
            >
              <UserCircle className="w-3.5 h-3.5" />
              <span>Profile</span>
            </button>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-xl bg-white hover:bg-red-50 border border-slate-200 text-slate-500 hover:text-red-600 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {toastMsg && (
          <div className="mb-5 p-4 rounded-2xl bg-white border border-[#f47d1f]/30 shadow-sm flex items-center justify-between text-sm font-medium text-slate-800">
            <span>{toastMsg}</span>
            <button
              onClick={() => setToastMsg("")}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* VIEW 1: CLIENT SHEET WORKSPACE */}
        {viewMode === "WORKSPACE" && (
          <div className="space-y-6">
            {/* Client Banner + Top Service Department Tabs */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_6px_25px_rgb(0,0,0,0.03)] overflow-hidden">
              <div className="p-5 sm:px-7 sm:py-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-white via-white to-[#f47d1f]/[0.04]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f47d1f]/10 text-[#f47d1f] text-[10px] font-extrabold uppercase tracking-wider">
                      Client Sheet
                    </span>
                    {activeClientObj?.website && (
                      <span className="text-xs text-slate-400">
                        {activeClientObj.website}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                    {activeClientObj?.name || "No Client Assigned Yet"}
                  </h2>
                </div>

                {/* Week Controls */}
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">
                      Week #
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={weekNumber}
                      onChange={(e) => {
                        const num = Number(e.target.value);
                        setWeekNumber(num);
                        setWeekLabel(`Week ${num} - Dec 2026`);
                      }}
                      className="w-12 bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={weekLabel}
                    onChange={(e) => setWeekLabel(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 w-36 focus:outline-none focus:border-[#f47d1f]"
                  />
                </div>
              </div>

              {/* TOP SERVICE TABS (Website Development | SEO | Ads | Social Media) */}
              <div className="px-5 sm:px-7 bg-slate-50/70 flex items-center gap-2 overflow-x-auto pt-3">
                {visibleServiceTabs.map((srv) => {
                  const Icon = srv.icon;
                  const isSelected = activeServiceTab === srv.id;
                  const hasLoggedData = activeServiceSections.length > 0 && isSelected;

                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => handleSelectServiceTab(srv.id)}
                      className={`px-4 py-2.5 rounded-t-2xl text-xs font-extrabold whitespace-nowrap transition flex items-center gap-2 border-t border-x cursor-pointer ${
                        isSelected
                          ? "bg-white border-slate-200/90 text-[#f47d1f] shadow-[0_-2px_10px_rgba(0,0,0,0.02)] -mb-[1px]"
                          : "bg-transparent border-transparent text-slate-500 hover:text-slate-800 hover:bg-white/50"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{srv.label}</span>
                      {hasLoggedData && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Split Workspace: Left = Today's Auto-Detected Day Form | Right = Service-Specific Weekly Log */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 7 Columns: Active Day Form */}
              <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-[0_6px_25px_rgb(0,0,0,0.03)] p-6 sm:p-7">
                <form onSubmit={handleSubmitReport} className="space-y-5">
                  {/* Auto-Detected Working Day Header (Monday = Day 1) */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-[#f47d1f]/10 via-[#f47d1f]/5 to-transparent border border-[#f47d1f]/20 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="px-3.5 py-2 rounded-xl bg-[#f47d1f] text-white font-extrabold text-sm shadow-xs">
                        {schedule.dayLabel}
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          {schedule.weekdayName} ({schedule.formattedDate})
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Auto-detected schedule (Week starts Monday = Day 1)
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600">
                      {ALL_SERVICES.find((s) => s.id === activeServiceTab)?.short} Log
                    </span>
                  </div>

                  {/* Single Day Task Textarea */}
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                      {schedule.dayLabel} Completed Tasks for{" "}
                      {ALL_SERVICES.find((s) => s.id === activeServiceTab)?.label} *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={dayTaskInput}
                      onChange={(e) => setDayTaskInput(e.target.value)}
                      placeholder={`Describe what you completed today (${schedule.weekdayName}) for ${
                        activeClientObj?.name || "this client"
                      }...`}
                      className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#f47d1f] focus:ring-4 focus:ring-[#f47d1f]/10"
                    />
                  </div>

                  {/* Department Performance Metrics */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-2.5">
                      {ALL_SERVICES.find((s) => s.id === activeServiceTab)?.short}{" "}
                      Metrics Update (Optional)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {deptFields.map((f) => (
                        <div key={f.key}>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            {f.label}
                          </label>
                          <input
                            type="text"
                            placeholder={f.placeholder}
                            value={metrics[f.key] || ""}
                            onChange={(e) =>
                              setMetrics({ ...metrics, [f.key]: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#f47d1f]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Proof Screenshot Upload + Live Links & Next Week Goal */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-300">
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-[#f47d1f]" />
                        <span>Upload {schedule.dayLabel} Proof Screenshots</span>
                      </label>
                      <p className="text-[11px] text-slate-500 mb-3">
                        Reviewed by Admin before showing on the Client Portal.
                      </p>

                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer transition">
                        <Upload className="w-3.5 h-3.5 text-[#f47d1f]" />
                        <span>{uploadingProof ? "Uploading..." : "Choose Images"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleProofUpload}
                          className="hidden"
                        />
                      </label>

                      {uploadedProofs.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {uploadedProofs.map((url, i) => (
                            <div
                              key={i}
                              className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200"
                            >
                              <img
                                src={url}
                                alt="Proof"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setUploadedProofs((prev) =>
                                    prev.filter((_, idx) => idx !== i)
                                  )
                                }
                                className="absolute top-0.5 right-0.5 bg-slate-900/75 text-white rounded-full p-0.5 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                          <LinkIcon className="w-3.5 h-3.5 text-[#f47d1f]" />
                          <span>Live Deliverable Link</span>
                        </label>
                        <input
                          type="text"
                          value={externalLinks}
                          onChange={(e) => setExternalLinks(e.target.value)}
                          placeholder="https://..."
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Next Week Action Plan
                        </label>
                        <input
                          type="text"
                          value={nextWeekPlan}
                          onChange={(e) => setNextWeekPlan(e.target.value)}
                          placeholder="Upcoming milestone..."
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={submitting || !selectedClientId}
                    className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#f47d1f] to-[#e56b0d] hover:from-[#e56b0d] hover:to-[#d45f06] text-white font-bold text-sm shadow-lg shadow-[#f47d1f]/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submitting
                        ? "Saving Update..."
                        : `Submit ${schedule.dayLabel} (${
                            ALL_SERVICES.find((s) => s.id === activeServiceTab)?.short
                          }) Update`}
                    </span>
                  </button>
                </form>
              </div>

              {/* Right 5 Columns: Service-Specific Weekly Log & Previous Days History */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_6px_25px_rgb(0,0,0,0.03)] p-6">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#f47d1f]">
                      {ALL_SERVICES.find((s) => s.id === activeServiceTab)?.label}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {activeClientObj?.name}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Previous & Current Weekly Log
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 mb-4">
                    Showing all logged days for{" "}
                    <strong>
                      {ALL_SERVICES.find((s) => s.id === activeServiceTab)?.short}
                    </strong>{" "}
                    on this client sheet
                  </p>

                  <div className="space-y-3.5">
                    {activeServiceSections.length === 0 && (
                      <div className="p-6 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                        <p className="text-xs font-semibold text-slate-500">
                          No{" "}
                          {ALL_SERVICES.find((s) => s.id === activeServiceTab)?.short}{" "}
                          tasks logged yet for {activeClientObj?.name}.
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Submit {schedule.dayLabel} on the left to start this week’s log.
                        </p>
                      </div>
                    )}

                    {activeServiceSections.map((sec: any) => {
                      let parsedMetrics: Record<string, string> = {};
                      try {
                        parsedMetrics = JSON.parse(sec.metricsJson || "{}");
                      } catch {}

                      return (
                        <div
                          key={sec.id}
                          className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-xs text-slate-900">
                              {sec.weekLabel}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                                sec.status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : sec.status === "NEEDS_REVISION"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {sec.status === "APPROVED" && (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                              {sec.status === "NEEDS_REVISION" && (
                                <AlertCircle className="w-3 h-3" />
                              )}
                              {sec.status === "PENDING_REVIEW" && (
                                <Clock className="w-3 h-3" />
                              )}
                              {sec.status.replace("_", " ")}
                            </span>
                          </div>

                          {/* Day-by-Day Entries List */}
                          <div className="space-y-1.5">
                            {sec.workDone
                              .split("\n")
                              .filter(Boolean)
                              .map((line: string, idx: number) => (
                                <div
                                  key={idx}
                                  className="p-2.5 rounded-xl bg-white border border-slate-200/70 text-xs text-slate-700 leading-relaxed"
                                >
                                  {line}
                                </div>
                              ))}
                          </div>

                          {/* Logged Metrics Badges */}
                          {Object.keys(parsedMetrics).length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {Object.entries(parsedMetrics).map(([k, v]) => (
                                <span
                                  key={k}
                                  className="px-2.5 py-1 rounded-lg bg-[#f47d1f]/10 text-[#f47d1f] text-[11px] font-bold"
                                >
                                  {k}: {String(v)}
                                </span>
                              ))}
                            </div>
                          )}

                          {sec.adminNote && (
                            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                              <strong>Admin Note:</strong> {sec.adminNote}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: ADD NEW CLIENT SHEET */}
        {viewMode === "ADD_CLIENT" && (
          <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-2xl bg-[#f47d1f]/10 text-[#f47d1f]">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Add New Client Sheet
                </h2>
                <p className="text-xs text-slate-500">
                  Create a new client tab and select their active services.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Client / Business Name *
                </label>
                <input
                  type="text"
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="e.g. Hardman Cleaning & Maintenance"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Client Website URL
                </label>
                <input
                  type="text"
                  value={newClientWebsite}
                  onChange={(e) => setNewClientWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#f47d1f]" />
                  <span>Select Active Services *</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ALL_SERVICES.map((srv) => {
                    const isChecked = selectedServices.includes(srv.id);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => toggleService(srv.id)}
                        className={`p-3.5 rounded-2xl border text-left transition flex items-center justify-between cursor-pointer ${
                          isChecked
                            ? "bg-[#f47d1f]/10 border-[#f47d1f] text-slate-900"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <span className="text-xs font-bold">{srv.label}</span>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                            isChecked
                              ? "bg-[#f47d1f] text-white"
                              : "bg-white border border-slate-300 text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={savingClient}
                  className="px-6 py-3 rounded-xl bg-[#f47d1f] hover:bg-[#e06d12] text-white text-sm font-bold shadow-md shadow-[#f47d1f]/25 transition cursor-pointer"
                >
                  {savingClient ? "Creating Sheet..." : "Create Client Sheet"}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("WORKSPACE")}
                  className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* VIEW 3: EMPLOYEE PROFILE (INTERNAL ONLY) */}
        {viewMode === "PROFILE" && (
          <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-6 sm:p-8">
            <div className="mb-6">
              <span className="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold uppercase tracking-wider mb-2">
                Internal Team Profile • Hidden from Clients
              </span>
              <h2 className="text-xl font-extrabold text-slate-900">
                Edit Your Specialist Profile
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Your name and profile photo are visible only on your workspace and in the Admin review queue.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="flex items-center gap-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="relative">
                  {profileAvatar ? (
                    <img
                      src={profileAvatar}
                      alt="Avatar"
                      className="w-20 h-20 rounded-full object-cover border-2 border-[#f47d1f]"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-[#f47d1f]/15 text-[#f47d1f] font-extrabold text-2xl flex items-center justify-center">
                      {profileName?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <label className="absolute bottom-0 right-0 p-1.5 rounded-full bg-[#f47d1f] text-white shadow cursor-pointer hover:bg-[#e06d12]">
                    <Camera className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900">Profile Photo</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {uploadingAvatar
                      ? "Uploading photo..."
                      : "Click the camera icon to upload your photo"}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Display Name *
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Role / Job Title
                </label>
                <input
                  type="text"
                  value={profileTitle}
                  onChange={(e) => setProfileTitle(e.target.value)}
                  placeholder="e.g. Senior Web Developer & SEO Lead"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full py-3.5 rounded-xl bg-[#f47d1f] hover:bg-[#e06d12] text-white text-sm font-bold shadow-md shadow-[#f47d1f]/25 transition cursor-pointer"
              >
                {savingProfile ? "Saving Profile..." : "Save Profile Changes"}
              </button>
            </form>
          </div>
        )}
      </main>

      {/* GOOGLE SHEETS STYLE BOTTOM CLIENT TABS BAR (AUTO-SYNCS ADMIN ASSIGNMENTS) */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-2 py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <div className="flex items-center gap-1.5 pr-3 border-r border-slate-200 text-slate-400 shrink-0">
              <FileSpreadsheet className="w-4 h-4 text-[#f47d1f]" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Client Sheets:
              </span>
            </div>

            {myClients.map((client: any) => {
              const isActive =
                viewMode === "WORKSPACE" && selectedClientId === client.id;
              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => handleSelectClientTab(client)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? "bg-[#f47d1f] text-white shadow-sm shadow-[#f47d1f]/25"
                      : "bg-slate-100/90 hover:bg-slate-200/70 text-slate-700"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isActive ? "bg-white" : "bg-[#f47d1f]"
                    }`}
                  />
                  <span>{client.name}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setViewMode("ADD_CLIENT")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1 border border-dashed cursor-pointer ${
                viewMode === "ADD_CLIENT"
                  ? "bg-[#f47d1f]/10 border-[#f47d1f] text-[#f47d1f]"
                  : "border-slate-300 text-slate-500 hover:border-[#f47d1f] hover:text-[#f47d1f]"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Client</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadData(false)}
            title="Sync Newly Assigned Clients"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-[11px] font-bold text-slate-600 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-[#f47d1f]" : ""}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </div>
    </div>
  );
}