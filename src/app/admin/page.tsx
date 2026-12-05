"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SalesWalyLoader from "@/components/SalesWalyLoader";
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  KeyRound,
  UserPlus,
  Building2,
  Send,
  LogOut,
  Eye,
  EyeOff,
  FileCheck2,
  Users,
  Layers,
  Image as ImageIcon,
  X,
  RotateCcw,
  ExternalLink,
  Copy,
  Globe,
  Search,
  Megaphone,
  Share2,
} from "lucide-react";

const LOGO_URL = "/logo.webp";

const ALL_SERVICES = [
  { id: "WEB_DEV", label: "Website Development", short: "Website", icon: Globe },
  { id: "SEO", label: "Search Engine Optimization (SEO)", short: "SEO", icon: Search },
  { id: "PAID_ADS", label: "Google & Meta Ads", short: "Ads", icon: Megaphone },
  { id: "SOCIAL_MEDIA", label: "Social Media Marketing", short: "Social Media", icon: Share2 },
];

const METRIC_LABELS: Record<string, string> = {
  pagesBuilt: "Pages Built / Updated",
  bugsFixed: "Issues Resolved",
  speedScore: "Site Speed Score",
  keywordsTop10: "Top 10 Google Rankings",
  organicClicks: "Organic Search Clicks",
  backlinksBuilt: "Authority Backlinks",
  adSpend: "Total Ad Investment ($)",
  leads: "Qualified Leads",
  cpl: "Cost Per Lead ($)",
  postsPublished: "Posts & Reels Published",
  reach: "Audience Reach",
  engagement: "Total Engagements",
};

function extractProofAssets(proofLinks?: string) {
  if (!proofLinks) return { images: [], links: [] };
  const tokens = proofLinks
    .split(/[\n,\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.startsWith("http") || t.startsWith("/uploads/"));

  const imageExtRegex = /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i;
  const images: string[] = [];
  const links: string[] = [];

  tokens.forEach((url) => {
    if (imageExtRegex.test(url) || url.startsWith("/uploads/")) {
      images.push(url);
    } else {
      links.push(url);
    }
  });

  return { images, links };
}

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<"REPORTS" | "CLIENTS" | "USERS">("REPORTS");
  const [reports, setReports] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [editingSections, setEditingSections] = useState<Record<string, any>>({});
  const [adminSummaries, setAdminSummaries] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  // Nested Drill-Down Tabs State: Employee -> Client Website -> Service
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("ALL");
  const [selectedClientTabId, setSelectedClientTabId] = useState<string>("");
  const [selectedServiceTabId, setSelectedServiceTabId] = useState<string>("ALL");

  // New Client Form
  const [clientName, setClientName] = useState("");
  const [clientWebsite, setClientWebsite] = useState("");
  const [clientServices, setClientServices] = useState<string[]>([
    "WEB_DEV",
    "SEO",
    "PAID_ADS",
    "SOCIAL_MEDIA",
  ]);

  // Assign Employee Form
  const [assignUserId, setAssignUserId] = useState("");
  const [assignClientId, setAssignClientId] = useState("");
  const [assignDept, setAssignDept] = useState("WEB_DEV");

  // Create User (Employee or Client) Form with Admin-Selected Password
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [userRole, setUserRole] = useState<"EMPLOYEE" | "CLIENT">("EMPLOYEE");
  const [userDept, setUserDept] = useState("WEB_DEV");
  const [userJobTitle, setUserJobTitle] = useState("");
  const [userClientId, setUserClientId] = useState("");

  // Password Reset Modal State
  const [resetUser, setResetUser] = useState<any>(null);
  const [newResetPass, setNewResetPass] = useState("");

  const loadAll = async () => {
    const repRes = await fetch("/api/reports", { cache: "no-store" });
    if (!repRes.ok) {
      router.push("/login/admin");
      return;
    }
    const repData = await repRes.json();
    if (repData.user.role !== "ADMIN") {
      router.push("/login/admin");
      return;
    }
    setReports(repData.reports);

    const secMap: Record<string, any> = {};
    const sumMap: Record<string, string> = {};
    repData.reports.forEach((r: any) => {
      sumMap[r.id] = r.adminSummary || "";
      r.sections.forEach((s: any) => {
        let parsedMetrics: Record<string, string> = {};
        try {
          parsedMetrics = JSON.parse(s.metricsJson || "{}");
        } catch {}

        secMap[s.id] = {
          workDone: s.workDone,
          nextWeekPlan: s.nextWeekPlan || "",
          proofLinks: s.proofLinks || "",
          metricsObj: parsedMetrics,
          adminNote: s.adminNote || "",
        };
      });
    });
    setEditingSections(secMap);
    setAdminSummaries(sumMap);

    const mgmtRes = await fetch("/api/admin/manage", { cache: "no-store" });
    if (mgmtRes.ok) {
      const mgmtData = await mgmtRes.json();
      setClients(mgmtData.clients);
      setUsers(mgmtData.users);

      // Default to first employee if available on initial load
      const empList = mgmtData.users.filter((u: any) => u.role === "EMPLOYEE");
      if (empList.length > 0 && selectedEmployeeId === "ALL") {
        setSelectedEmployeeId(empList[0].id);
      }
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login/admin");
  };

  // Section Approve or Return for Revision
  const handleSectionAction = async (
    sectionId: string,
    status: "APPROVED" | "NEEDS_REVISION"
  ) => {
    const draft = editingSections[sectionId];
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ADMIN_UPDATE_SECTION",
        sectionId,
        workDone: draft.workDone,
        nextWeekPlan: draft.nextWeekPlan,
        proofLinks: draft.proofLinks,
        metricsJson: draft.metricsObj || {},
        adminNote: draft.adminNote,
        status,
      }),
    });
    if (res.ok) {
      setToast(
        status === "APPROVED"
          ? "✅ Section changes saved and approved!"
          : "↩️ Section returned to employee with revision note."
      );
      loadAll();
    }
  };

  // Publish Weekly Report to Client Portal
  const handlePublishReport = async (reportId: string) => {
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ADMIN_PUBLISH_REPORT",
        reportId,
        adminSummary: adminSummaries[reportId] || "",
      }),
    });
    if (res.ok) {
      setToast("🚀 Report published! Now live on the Client Dashboard.");
      loadAll();
    }
  };

  // Delete Weekly Report
  const handleDeleteReport = async (reportId: string) => {
    if (!confirm("Are you sure you want to permanently delete this weekly report?")) return;
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADMIN_DELETE_REPORT", reportId }),
    });
    setToast("🗑️ Weekly report deleted.");
    loadAll();
  };

  // Create Client
  const createClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || clientServices.length === 0) return;
    const res = await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "CREATE_CLIENT",
        name: clientName,
        website: clientWebsite,
        activeServices: clientServices.join(","),
      }),
    });
    if (res.ok) {
      setClientName("");
      setClientWebsite("");
      setToast("✅ New client created!");
      loadAll();
    }
  };

  // Delete Client
  const deleteClient = async (clientId: string, name: string) => {
    if (
      !confirm(
        `Remove "${name}"? This will also delete all weekly reports and assignments for this client.`
      )
    )
      return;
    await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "DELETE_CLIENT", clientId }),
    });
    setToast(`🗑️ Client "${name}" removed.`);
    loadAll();
  };

  // Create Employee or Client Account with Custom Credentials
  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "CREATE_USER",
        name: userName,
        email: userEmail,
        password: userPassword,
        role: userRole,
        department: userDept,
        jobTitle: userJobTitle,
        clientId: userClientId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast(`❌ ${data.error || "Failed to create account"}`);
      return;
    }
    setUserName("");
    setUserEmail("");
    setUserPassword("");
    setUserJobTitle("");
    setToast(`✅ ${userRole} dashboard access created! Share the email & password.`);
    loadAll();
  };

  // Delete User
  const deleteUser = async (userId: string, name: string) => {
    if (!confirm(`Permanently remove user "${name}" and revoke their portal access?`)) return;
    const res = await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "DELETE_USER", userId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast(`❌ ${data.error}`);
      return;
    }
    setToast(`🗑️ User "${name}" removed.`);
    loadAll();
  };

  // Reset Password
  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser || !newResetPass) return;
    await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "RESET_PASSWORD",
        userId: resetUser.id,
        newPassword: newResetPass,
      }),
    });
    setToast(`🔑 Password updated for ${resetUser.name}.`);
    setResetUser(null);
    setNewResetPass("");
  };

  // Assign Employee to Client
  const assignEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignUserId || !assignClientId) return;
    await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "ASSIGN_EMPLOYEE",
        userId: assignUserId,
        clientId: assignClientId,
        department: assignDept,
      }),
    });
    setToast("✅ Specialist assigned to client!");
    loadAll();
  };

  // Remove Assignment
  const removeAssignment = async (assignmentId: string) => {
    await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "REMOVE_ASSIGNMENT", assignmentId }),
    });
    setToast("🗑️ Assignment removed.");
    loadAll();
  };

  const toggleClientService = (id: string) => {
    setClientServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const copyBrandedClientLink = (clientName: string) => {
    const url = `${window.location.origin}/?client=${encodeURIComponent(clientName)}`;
    navigator.clipboard.writeText(url);
    setToast(`🔗 Copied branded client login link: ${url}`);
  };

  // --- DERIVED NESTED TAB DATA FOR REPORT QUEUE ---
  const employeeUsers = users.filter((u) => u.role === "EMPLOYEE");
  const activeEmployeeObj = employeeUsers.find((u) => u.id === selectedEmployeeId);

  // Filter reports that contain sections submitted by selectedEmployeeId (or all if "ALL")
  const employeeFilteredReports = reports
    .map((rep) => {
      const matchingSections =
        selectedEmployeeId === "ALL"
          ? rep.sections
          : rep.sections.filter((s: any) => s.employeeId === selectedEmployeeId);
      return { ...rep, sections: matchingSections };
    })
    .filter((rep) => rep.sections.length > 0);

  // Build unique Client Website Tabs for this Employee
  const employeeClientsMap = new Map<string, any>();
  employeeFilteredReports.forEach((rep) => {
    if (!employeeClientsMap.has(rep.clientId)) {
      employeeClientsMap.set(rep.clientId, rep.client);
    }
  });
  const employeeClientTabs = Array.from(employeeClientsMap.values());

  // Determine effective Client Website Tab
  const effectiveClientTabId =
    selectedClientTabId && employeeClientsMap.has(selectedClientTabId)
      ? selectedClientTabId
      : employeeClientTabs[0]?.id || "";

  const activeClientTabObj = employeeClientsMap.get(effectiveClientTabId);

  // Reports for the selected Client Website Tab
  const clientScopedReports = employeeFilteredReports.filter(
    (rep) => rep.clientId === effectiveClientTabId
  );

  // Service tabs available on this Client Website
  const availableClientServices = activeClientTabObj?.activeServices
    ? ALL_SERVICES.filter((s) => activeClientTabObj.activeServices.split(",").includes(s.id))
    : ALL_SERVICES;

  const pendingReportsCount = reports.filter((r) => r.status !== "PUBLISHED").length;

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-900">
      {/* Top Executive Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="h-1 w-full bg-gradient-to-r from-[#f47d1f] via-[#ff9a44] to-[#f47d1f]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={LOGO_URL}
              alt="SalesWaly"
              className="h-9 w-auto object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div className="h-7 w-[1px] bg-slate-200 hidden sm:block" />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#f47d1f]">
                SalesWaly Executive Control Center
              </span>
              <h1 className="text-lg font-extrabold text-slate-900 leading-tight">
                Admin Review & Portal Management
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setTab("REPORTS")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                tab === "REPORTS"
                  ? "bg-[#f47d1f] text-white shadow-sm shadow-[#f47d1f]/25"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-700"
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Employee Reports</span>
              {pendingReportsCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-white text-[#f47d1f] text-[10px] font-extrabold">
                  {pendingReportsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setTab("CLIENTS")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                tab === "CLIENTS"
                  ? "bg-[#f47d1f] text-white shadow-sm shadow-[#f47d1f]/25"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-700"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Clients & Roles ({clients.length})</span>
            </button>

            <button
              onClick={() => setTab("USERS")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                tab === "USERS"
                  ? "bg-[#f47d1f] text-white shadow-sm shadow-[#f47d1f]/25"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-700"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Logins & Passwords ({users.length})</span>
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7">
        {toast && (
          <div className="mb-6 p-4 rounded-2xl bg-white border border-[#f47d1f]/30 shadow-sm flex items-center justify-between text-sm font-medium text-slate-800">
            <span>{toast}</span>
            <button
              onClick={() => setToast("")}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 1: NESTED EMPLOYEE -> CLIENT WEBSITE -> SERVICE TABS */}
        {tab === "REPORTS" && (
          <div className="space-y-6">
            {/* LEVEL 1: EMPLOYEE SELECTOR TABS */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-[0_6px_25px_rgb(0,0,0,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  1. Select Specialist / Employee
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  {employeeUsers.length} Team Members
                </span>
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {employeeUsers.map((emp) => {
                  const isActive = selectedEmployeeId === emp.id;
                  const empSubmissionsCount = reports.filter((r) =>
                    r.sections.some((s: any) => s.employeeId === emp.id)
                  ).length;

                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => {
                        setSelectedEmployeeId(emp.id);
                        setSelectedClientTabId("");
                        setSelectedServiceTabId("ALL");
                      }}
                      className={`px-4 py-2.5 rounded-2xl border text-left transition flex items-center gap-3 shrink-0 cursor-pointer ${
                        isActive
                          ? "bg-[#f47d1f] border-[#f47d1f] text-white shadow-md shadow-[#f47d1f]/20"
                          : "bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-800"
                      }`}
                    >
                      {emp.avatarUrl ? (
                        <img
                          src={emp.avatarUrl}
                          alt={emp.name}
                          className="w-8 h-8 rounded-full object-cover border border-white/60"
                        />
                      ) : (
                        <div
                          className={`w-8 h-8 rounded-full font-extrabold text-xs flex items-center justify-center ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-[#f47d1f]/15 text-[#f47d1f]"
                          }`}
                        >
                          {emp.name?.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-extrabold leading-tight">{emp.name}</p>
                        <p
                          className={`text-[10px] font-medium ${
                            isActive ? "text-white/85" : "text-slate-500"
                          }`}
                        >
                          {emp.jobTitle || emp.department?.replace("_", " ")} •{" "}
                          {empSubmissionsCount} reports
                        </p>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedEmployeeId("ALL");
                    setSelectedClientTabId("");
                    setSelectedServiceTabId("ALL");
                  }}
                  className={`px-4 py-2.5 rounded-2xl border text-xs font-bold shrink-0 transition cursor-pointer ${
                    selectedEmployeeId === "ALL"
                      ? "bg-slate-900 border-slate-900 text-white"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600"
                  }`}
                >
                  All Submissions ({reports.length})
                </button>
              </div>
            </div>

            {/* LEVEL 2: CLIENT WEBSITE TABS FOR SELECTED EMPLOYEE */}
            {employeeClientTabs.length === 0 ? (
              <div className="p-14 text-center bg-white border border-slate-200 rounded-3xl text-slate-500">
                <p className="font-bold text-slate-700">
                  No reports submitted yet by{" "}
                  {activeEmployeeObj ? activeEmployeeObj.name : "this specialist"}.
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Once they submit daily updates from their workspace, their client website tabs will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_8px_30px_rgb(0,0,0,0.03)] overflow-hidden">
                {/* Client Website Tabs Strip */}
                <div className="px-6 pt-5 bg-slate-50/80 border-b border-slate-200/80">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      2. Select Client Website ({activeEmployeeObj?.name || "All Team"})
                    </span>
                    {activeClientTabObj?.website && (
                      <a
                        href={
                          activeClientTabObj.website.startsWith("http")
                            ? activeClientTabObj.website
                            : `https://${activeClientTabObj.website}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#f47d1f] hover:underline"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>{activeClientTabObj.website}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto">
                    {employeeClientTabs.map((clientObj: any) => {
                      const isClientActive = effectiveClientTabId === clientObj.id;
                      return (
                        <button
                          key={clientObj.id}
                          type="button"
                          onClick={() => {
                            setSelectedClientTabId(clientObj.id);
                            setSelectedServiceTabId("ALL");
                          }}
                          className={`px-4 py-2.5 rounded-t-2xl text-xs font-extrabold whitespace-nowrap transition flex items-center gap-2 border-t border-x cursor-pointer ${
                            isClientActive
                              ? "bg-white border-slate-200/90 text-[#f47d1f] -mb-[1px] shadow-[0_-2px_10px_rgba(0,0,0,0.02)]"
                              : "bg-transparent border-transparent text-slate-500 hover:text-slate-900 hover:bg-white/60"
                          }`}
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          <span>{clientObj.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* LEVEL 3: SERVICE DEPARTMENT TABS INSIDE THE SELECTED CLIENT WEBSITE */}
                <div className="px-6 py-4 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
                      3. Service Filter:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedServiceTabId("ALL")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        selectedServiceTabId === "ALL"
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                      }`}
                    >
                      All Services
                    </button>

                    {availableClientServices.map((srv) => {
                      const Icon = srv.icon;
                      const isSrvActive = selectedServiceTabId === srv.id;
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => setSelectedServiceTabId(srv.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            isSrvActive
                              ? "bg-[#f47d1f] text-white shadow-xs"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{srv.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* WEEKLY REPORTS FOR THIS CLIENT & SERVICE */}
                <div className="p-6 space-y-8">
                  {clientScopedReports.map((rep) => {
                    const visibleSections =
                      selectedServiceTabId === "ALL"
                        ? rep.sections
                        : rep.sections.filter(
                            (s: any) => s.department === selectedServiceTabId
                          );

                    return (
                      <div
                        key={rep.id}
                        className="rounded-3xl border border-slate-200/90 bg-slate-50/40 overflow-hidden"
                      >
                        {/* Week Header + Publish Action */}
                        <div className="p-5 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-lg font-extrabold text-slate-900">
                              {rep.client.name}
                            </h3>
                            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#f47d1f]/10 text-[#f47d1f]">
                              {rep.weekLabel}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                rep.status === "PUBLISHED"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {rep.status === "PUBLISHED" ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              {rep.status}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <button
                              onClick={() => handleDeleteReport(rep.id)}
                              title="Delete Report"
                              className="p-2.5 rounded-xl bg-white hover:bg-red-50 border border-slate-200 text-slate-500 hover:text-red-600 transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handlePublishReport(rep.id)}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>
                                {rep.status === "PUBLISHED"
                                  ? "Update Live Client Report"
                                  : "Approve & Publish to Client"}
                              </span>
                            </button>
                          </div>
                        </div>

                        <div className="p-6 space-y-6">
                          {/* Executive Summary Input */}
                          <div>
                            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                              Executive Summary for Client (Shown at Top of Client Portal)
                            </label>
                            <textarea
                              rows={2}
                              value={adminSummaries[rep.id] || ""}
                              onChange={(e) =>
                                setAdminSummaries({
                                  ...adminSummaries,
                                  [rep.id]: e.target.value,
                                })
                              }
                              placeholder="Write a clear weekly summary for the client..."
                              className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[#f47d1f]"
                            />
                          </div>

                          {visibleSections.length === 0 ? (
                            <p className="text-xs text-slate-500 py-4 text-center bg-white rounded-2xl border border-dashed border-slate-200">
                              No updates submitted under this specific service filter for{" "}
                              {rep.weekLabel}.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                              {visibleSections.map((sec: any) => {
                                const edit = editingSections[sec.id] || {};
                                const metricsObj = edit.metricsObj || {};
                                const metricKeys = Object.keys(metricsObj);
                                const { images, links } = extractProofAssets(
                                  edit.proofLinks
                                );

                                return (
                                  <div
                                    key={sec.id}
                                    className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4"
                                  >
                                    {/* Employee Profile Header */}
                                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                                      <div className="flex items-center gap-3">
                                        {sec.employee?.avatarUrl ? (
                                          <img
                                            src={sec.employee.avatarUrl}
                                            alt={sec.employee.name}
                                            className="w-10 h-10 rounded-full object-cover border-2 border-[#f47d1f]/40"
                                          />
                                        ) : (
                                          <div className="w-10 h-10 rounded-full bg-[#f47d1f]/15 text-[#f47d1f] font-extrabold text-sm flex items-center justify-center">
                                            {sec.employee?.name?.charAt(0).toUpperCase()}
                                          </div>
                                        )}
                                        <div>
                                          <span className="text-[11px] font-extrabold text-[#f47d1f] uppercase tracking-wider">
                                            {sec.department.replace("_", " ")}
                                          </span>
                                          <p className="text-xs font-bold text-slate-900">
                                            {sec.employee?.name}
                                            {sec.employee?.jobTitle && (
                                              <span className="font-normal text-slate-500">
                                                {" "}
                                                • {sec.employee.jobTitle}
                                              </span>
                                            )}
                                          </p>
                                        </div>
                                      </div>

                                      <span
                                        className={`inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full font-bold ${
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
                                        {sec.status.replace("_", " ")}
                                      </span>
                                    </div>

                                    {/* Plain-Text Metrics Boxes */}
                                    {metricKeys.length > 0 && (
                                      <div>
                                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-2">
                                          Performance Metrics
                                        </label>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                          {metricKeys.map((key) => (
                                            <div
                                              key={key}
                                              className="p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                                            >
                                              <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                                                {METRIC_LABELS[key] || key}
                                              </span>
                                              <input
                                                type="text"
                                                value={metricsObj[key] || ""}
                                                onChange={(e) =>
                                                  setEditingSections({
                                                    ...editingSections,
                                                    [sec.id]: {
                                                      ...edit,
                                                      metricsObj: {
                                                        ...metricsObj,
                                                        [key]: e.target.value,
                                                      },
                                                    },
                                                  })
                                                }
                                                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none focus:text-[#f47d1f]"
                                              />
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Editable Day-by-Day Tasks */}
                                    <div>
                                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                        Completed Tasks (Edit before publishing to client)
                                      </label>
                                      <textarea
                                        rows={4}
                                        value={edit.workDone || ""}
                                        onChange={(e) =>
                                          setEditingSections({
                                            ...editingSections,
                                            [sec.id]: {
                                              ...edit,
                                              workDone: e.target.value,
                                            },
                                          })
                                        }
                                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                                      />
                                    </div>

                                    {/* Uploaded Proof Screenshots Preview */}
                                    {images.length > 0 && (
                                      <div>
                                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5 flex items-center gap-1">
                                          <ImageIcon className="w-3.5 h-3.5 text-[#f47d1f]" />
                                          <span>
                                            Proof Screenshots (Click to Inspect)
                                          </span>
                                        </label>
                                        <div className="flex flex-wrap gap-2">
                                          {images.map((imgUrl, idx) => (
                                            <button
                                              key={idx}
                                              type="button"
                                              onClick={() => setLightboxImg(imgUrl)}
                                              className="w-20 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 hover:ring-2 hover:ring-[#f47d1f] transition cursor-pointer"
                                            >
                                              <img
                                                src={imgUrl}
                                                alt="Proof"
                                                className="w-full h-full object-cover"
                                              />
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Editable Proof URLs & Links */}
                                    <div>
                                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                        Proof Image Paths & Live Links (1 per line)
                                      </label>
                                      <textarea
                                        rows={2}
                                        value={edit.proofLinks || ""}
                                        onChange={(e) =>
                                          setEditingSections({
                                            ...editingSections,
                                            [sec.id]: {
                                              ...edit,
                                              proofLinks: e.target.value,
                                            },
                                          })
                                        }
                                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                                      />
                                      {links.length > 0 && (
                                        <div className="mt-1.5 flex flex-wrap gap-2">
                                          {links.map((u, idx) => (
                                            <a
                                              key={idx}
                                              href={u}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#f47d1f] hover:underline"
                                            >
                                              <ExternalLink className="w-3 h-3" /> Open Link #
                                              {idx + 1}
                                            </a>
                                          ))}
                                        </div>
                                      )}
                                    </div>

                                    {/* Next Week Roadmap */}
                                    <div>
                                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                        Next Week Roadmap
                                      </label>
                                      <input
                                        type="text"
                                        value={edit.nextWeekPlan || ""}
                                        onChange={(e) =>
                                          setEditingSections({
                                            ...editingSections,
                                            [sec.id]: {
                                              ...edit,
                                              nextWeekPlan: e.target.value,
                                            },
                                          })
                                        }
                                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                                      />
                                    </div>

                                    {/* Revision Note */}
                                    <div>
                                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                        Revision Note (If returning to specialist)
                                      </label>
                                      <input
                                        type="text"
                                        placeholder="e.g. Please attach screenshot of analytics"
                                        value={edit.adminNote || ""}
                                        onChange={(e) =>
                                          setEditingSections({
                                            ...editingSections,
                                            [sec.id]: {
                                              ...edit,
                                              adminNote: e.target.value,
                                            },
                                          })
                                        }
                                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                                      />
                                    </div>

                                    {/* Approve / Return Buttons */}
                                    <div className="flex gap-2 pt-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleSectionAction(sec.id, "APPROVED")
                                        }
                                        className="flex-1 py-2.5 rounded-xl bg-[#f47d1f] hover:bg-[#e06d12] text-white text-xs font-bold shadow-sm transition cursor-pointer"
                                      >
                                        ✓ Save & Approve Section
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleSectionAction(sec.id, "NEEDS_REVISION")
                                        }
                                        className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold transition inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" /> Return
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CLIENTS & DEPARTMENT ROLE ASSIGNMENTS */}
        {tab === "CLIENTS" && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Add New Client Card */}
              <form
                onSubmit={createClient}
                className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-[#f47d1f]/10 text-[#f47d1f]">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">
                      Add New Agency Client
                    </h3>
                    <p className="text-xs text-slate-500">
                      Select active services for this client’s dashboard
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Client Business Name *"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                  />
                  <input
                    placeholder="Website URL (https://...)"
                    value={clientWebsite}
                    onChange={(e) => setClientWebsite(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                  />
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-600 mb-2 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-[#f47d1f]" /> Active Services:
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_SERVICES.map((srv) => {
                      const active = clientServices.includes(srv.id);
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => toggleClientService(srv.id)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold text-left flex items-center justify-between cursor-pointer ${
                            active
                              ? "bg-[#f47d1f]/10 border-[#f47d1f] text-slate-900"
                              : "bg-slate-50 border-slate-200 text-slate-500"
                          }`}
                        >
                          <span>{srv.label}</span>
                          {active && <span className="text-[#f47d1f]">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button className="w-full py-3 rounded-xl bg-[#f47d1f] hover:bg-[#e06d12] text-white text-xs font-bold shadow-sm transition cursor-pointer">
                  + Create Client Profile
                </button>
              </form>

              {/* Assign Specialist to Client Card */}
              <form
                onSubmit={assignEmployee}
                className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-[#f47d1f]/10 text-[#f47d1f]">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">
                      Assign Specialist to Client
                    </h3>
                    <p className="text-xs text-slate-500">
                      Automatically adds a new Client Sheet tab to the employee’s workspace
                    </p>
                  </div>
                </div>

                <select
                  required
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#f47d1f]"
                >
                  <option value="">1. Select Specialist...</option>
                  {employeeUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.department?.replace("_", " ")})
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    required
                    value={assignClientId}
                    onChange={(e) => setAssignClientId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#f47d1f]"
                  >
                    <option value="">2. Select Client...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={assignDept}
                    onChange={(e) => setAssignDept(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#f47d1f]"
                  >
                    {ALL_SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer">
                  Assign Role to Specialist
                </button>
              </form>
            </div>

            {/* Active Clients Directory */}
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900 mb-4">
                All Agency Clients & Assigned Specialists
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {clients.map((c) => (
                  <div
                    key={c.id}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-extrabold text-base text-slate-900">
                            {c.name}
                          </h4>
                          <p className="text-xs text-slate-500">{c.website || "No URL"}</p>
                        </div>
                        <button
                          onClick={() => deleteClient(c.id, c.name)}
                          title="Remove Client"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase text-slate-400">
                          Assigned Team Members
                        </p>
                        {c.assignments?.length === 0 && (
                          <p className="text-xs text-slate-400">No specialists assigned yet</p>
                        )}
                        {c.assignments?.map((a: any) => (
                          <div
                            key={a.id}
                            className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/60"
                          >
                            <span className="font-semibold text-slate-700">
                              {a.user.name}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold text-[#f47d1f]">
                                {a.department}
                              </span>
                              <button
                                onClick={() => removeAssignment(a.id)}
                                title="Unassign"
                                className="text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyBrandedClientLink(c.name)}
                      className="w-full py-2 px-3 rounded-xl bg-white hover:bg-[#f47d1f]/10 border border-slate-200 hover:border-[#f47d1f]/40 text-xs font-bold text-slate-700 hover:text-[#f47d1f] transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy Client Login Link
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: USER ACCOUNTS, CUSTOM PASSWORDS & ACCESS REMOVAL */}
        {tab === "USERS" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Create Employee or Client Login with Custom Password */}
            <form
              onSubmit={createUser}
              className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-4 h-fit"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#f47d1f]/10 text-[#f47d1f]">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    Grant Dashboard Access
                  </h3>
                  <p className="text-xs text-slate-500">
                    Set login email & custom password for Employee or Client
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["EMPLOYEE", "CLIENT"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setUserRole(r)}
                      className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        userRole === r
                          ? "bg-[#f47d1f] border-[#f47d1f] text-white"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      {r === "EMPLOYEE" ? "Employee Portal" : "Client Portal"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Full Name *
                </label>
                <input
                  required
                  placeholder={
                    userRole === "EMPLOYEE" ? "e.g. Bilal Ahmed" : "e.g. Odin Motors Team"
                  }
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Login Email *
                </label>
                <input
                  required
                  type="email"
                  placeholder="user@domain.com"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Set Login Password *
                </label>
                <div className="relative">
                  <input
                    required
                    type={showNewPass ? "text" : "password"}
                    placeholder="Choose a strong password"
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#f47d1f] cursor-pointer"
                  >
                    {showNewPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {userRole === "EMPLOYEE" ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Primary Department Role
                    </label>
                    <select
                      value={userDept}
                      onChange={(e) => setUserDept(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#f47d1f]"
                    >
                      {ALL_SERVICES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Job Title (Optional)
                    </label>
                    <input
                      placeholder="e.g. Senior WordPress Developer"
                      value={userJobTitle}
                      onChange={(e) => setUserJobTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Link to Client Company *
                  </label>
                  <select
                    required
                    value={userClientId}
                    onChange={(e) => setUserClientId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#f47d1f]"
                  >
                    <option value="">Select Client Company...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button className="w-full py-3 rounded-xl bg-[#f47d1f] hover:bg-[#e06d12] text-white text-xs font-bold shadow-md shadow-[#f47d1f]/25 transition cursor-pointer">
                Create & Approve Dashboard Access
              </button>
            </form>

            {/* Right 2 Columns: Active Users Directory with Password Reset & Delete */}
            <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900 mb-1">
                Active Portal Accounts (Team & Clients)
              </h3>
              <p className="text-xs text-slate-500 mb-5">
                Manage credentials, reset passwords, or revoke dashboard access anytime.
              </p>

              <div className="space-y-3">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      {u.avatarUrl ? (
                        <img
                          src={u.avatarUrl}
                          alt={u.name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#f47d1f]/15 text-[#f47d1f] font-extrabold text-sm flex items-center justify-center">
                          {u.name?.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{u.name}</span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              u.role === "ADMIN"
                                ? "bg-purple-100 text-purple-700"
                                : u.role === "EMPLOYEE"
                                ? "bg-orange-100 text-[#f47d1f]"
                                : "bg-sky-100 text-sky-700"
                            }`}
                          >
                            {u.role}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {u.email}
                          {u.department && ` • ${u.department.replace("_", " ")}`}
                          {u.client?.name && ` • Client: ${u.client.name}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResetUser(u);
                          setNewResetPass("");
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 transition cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#f47d1f]" />
                        <span>Change Password</span>
                      </button>

                      {u.role !== "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => deleteUser(u.id, u.name)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-red-50 border border-red-200 text-xs font-bold text-red-600 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Password Reset Modal */}
      {resetUser && (
        <div
          onClick={() => setResetUser(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handlePasswordReset}
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">
                Set New Password for {resetUser.name}
              </h3>
              <button
                type="button"
                onClick={() => setResetUser(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">Email: {resetUser.email}</p>
            <input
              type="text"
              required
              minLength={4}
              placeholder="Enter new password..."
              value={newResetPass}
              onChange={(e) => setNewResetPass(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#f47d1f]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetUser(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#f47d1f] text-white text-xs font-bold cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Proof Image Lightbox Modal */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-700">
                Submitted Proof Screenshot
              </span>
              <button
                onClick={() => setLightboxImg(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[80vh]">
              <img
                src={lightboxImg}
                alt="Proof Preview"
                className="max-h-[80vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}