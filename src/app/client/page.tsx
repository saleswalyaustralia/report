"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SalesWalyLoader from "@/components/SalesWalyLoader";
import {
  CheckCircle2,
  Calendar,
  Printer,
  LogOut,
  ExternalLink,
  Image as ImageIcon,
  Sparkles,
  ArrowUpRight,
  Layers,
  Globe,
  Search,
  Megaphone,
  Share2,
  X,
  TrendingUp,
  FileText,
  Target,
  Check,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const LOGO_URL = "/logo.webp";

// Translates raw metric keys into plain, executive English labels
const METRIC_LABELS: Record<string, string> = {
  pagesBuilt: "Pages Built & Updated",
  bugsFixed: "Technical Issues Resolved",
  speedScore: "Website Speed Score",
  keywordsTop10: "Top 10 Google Rankings",
  organicClicks: "Organic Search Clicks",
  backlinksBuilt: "Authority Backlinks Built",
  adSpend: "Total Ad Investment ($)",
  leads: "Qualified Leads Generated",
  cpl: "Avg. Cost Per Lead ($)",
  postsPublished: "Posts & Reels Published",
  reach: "Total Audience Reach",
  engagement: "Total Engagements",
};

const DEPARTMENT_META: Record<
  string,
  {
    title: string;
    subtitle: string;
    impactNote: string;
    icon: any;
    badgeBg: string;
    badgeText: string;
  }
> = {
  PAID_ADS: {
    title: "Google & Meta Paid Advertising",
    subtitle: "Targeted lead generation, campaign optimization & ad spend ROI",
    impactNote: "Focused on lowering acquisition costs and capturing high-intent leads.",
    icon: Megaphone,
    badgeBg: "bg-orange-50 border-orange-200/80",
    badgeText: "text-[#f47d1f]",
  },
  SEO: {
    title: "Search Engine Optimization (SEO)",
    subtitle: "Organic search visibility, keyword rankings & technical authority",
    impactNote: "Strengthening long-term search rankings and organic buyer traffic.",
    icon: Search,
    badgeBg: "bg-emerald-50 border-emerald-200/80",
    badgeText: "text-emerald-700",
  },
  SOCIAL_MEDIA: {
    title: "Social Media Marketing & Brand Growth",
    subtitle: "Content publishing, creative storytelling & audience engagement",
    impactNote: "Building consistent brand authority and community engagement.",
    icon: Share2,
    badgeBg: "bg-sky-50 border-sky-200/80",
    badgeText: "text-sky-700",
  },
  WEB_DEV: {
    title: "Website Development & Technical Engineering",
    subtitle: "Custom page builds, UI/UX enhancements, speed & site stability",
    impactNote: "Delivering a fast, reliable, conversion-ready digital experience.",
    icon: Globe,
    badgeBg: "bg-violet-50 border-violet-200/80",
    badgeText: "text-violet-700",
  },
};

// Strips internal "[Dec 5]" date stamps and "Day 1 (Monday):" prefixes so the client reads a cohesive report
function formatWeeklyDeliverables(rawWorkDone?: string): string[] {
  if (!rawWorkDone) return [];
  return rawWorkDone
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const cleaned = line
        .replace(/^\[[^\]]+\]\s*/i, "")
        .replace(/^Day\s*\d+\s*(?:\([^)]*\))?\s*[:\-–]\s*/i, "");
      return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    });
}

// Separates uploaded proof images from live website/Drive links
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

export default function ClientDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReportId, setSelectedReportId] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const res = await fetch("/api/reports", { cache: "no-store" });
      if (!res.ok) {
        router.push("/");
        return;
      }
      const data = await res.json();
      if (data.user.role !== "CLIENT") {
        router.push("/");
        return;
      }
      setUser(data.user);
      setReports(data.reports);
      if (data.reports.length > 0) {
        setSelectedReportId(data.reports[0].id);
      }
    };
    load();
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-[#f47d1f] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">
            Loading your executive performance report...
          </p>
        </div>
      </div>
    );
  }

  const currentReport =
    reports.find((r) => r.id === selectedReportId) || reports[0];

  const visibleSections =
    currentReport?.sections?.filter(
      (s: any) => activeTab === "ALL" || s.department === activeTab
    ) || [];

  // Period-over-period trend data for Recharts
  const chartData = [...reports]
    .reverse()
    .map((rep) => {
      let totalLeads = 0;
      let organicClicks = 0;
      let socialReach = 0;

      rep.sections?.forEach((sec: any) => {
        try {
          const m = JSON.parse(sec.metricsJson || "{}");
          if (m.leads)
            totalLeads += Number(String(m.leads).replace(/[^0-9.]/g, "")) || 0;
          if (m.organicClicks)
            organicClicks +=
              Number(String(m.organicClicks).replace(/[^0-9.]/g, "")) || 0;
          if (m.reach)
            socialReach += Number(String(m.reach).replace(/[^0-9.]/g, "")) || 0;
        } catch {}
      });

      return {
        week: `Report #${rep.weekNumber}`,
        Leads: totalLeads,
        "Organic Clicks": organicClicks,
        "Social Reach": socialReach,
      };
    });

  // Collect key metrics across all approved sections for top executive strip
  const topHighlights: { label: string; value: string; dept: string }[] = [];
  currentReport?.sections?.forEach((sec: any) => {
    try {
      const m = JSON.parse(sec.metricsJson || "{}");
      Object.entries(m).forEach(([k, v]) => {
        if (v && topHighlights.length < 4) {
          topHighlights.push({
            label: METRIC_LABELS[k] || k,
            value: String(v),
            dept: sec.department.replace("_", " "),
          });
        }
      });
    } catch {}
  });

  // Count total completed milestones across the full reporting cycle
  const totalCompletedItems =
    currentReport?.sections?.reduce((acc: number, sec: any) => {
      return acc + formatWeeklyDeliverables(sec.workDone).length;
    }, 0) || 0;

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-900 print:bg-white">
      {/* Top Executive Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 print:static">
        <div className="h-1 w-full bg-gradient-to-r from-[#f47d1f] via-[#ff9a44] to-[#f47d1f]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          {/* Left: Agency Logo + Client Name */}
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
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#f47d1f]">
                  Client Performance Portal
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> Verified Report
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                {user.client?.name || "Client Performance Report"}
              </h1>
            </div>
          </div>

          {/* Right: Report Period Selector, Print PDF & Logout */}
          <div className="flex items-center gap-2.5 print:hidden">
            {reports.length > 0 && (
              <div className="relative flex items-center">
                <Calendar className="w-4 h-4 text-[#f47d1f] absolute left-3 pointer-events-none" />
                <select
                  value={selectedReportId}
                  onChange={(e) => setSelectedReportId(e.target.value)}
                  className="pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold focus:outline-none focus:border-[#f47d1f] cursor-pointer"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.weekLabel}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f47d1f] hover:bg-[#e06d12] text-white text-xs font-semibold shadow-sm shadow-[#f47d1f]/25 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Export Full PDF</span>
            </button>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {!currentReport ? (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-14 text-center shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#f47d1f]/10 text-[#f47d1f] flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Your Complete Performance Report Is Being Finalized
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-2 leading-relaxed">
              Our team is currently compiling and quality-checking all deliverables for this reporting cycle. Once published, your full performance breakdown will appear right here.
            </p>
          </div>
        ) : (
          <>
            {/* 1. Executive Report Header Card */}
            <section className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] overflow-hidden">
              <div className="p-6 sm:p-9 flex flex-col lg:flex-row lg:items-start justify-between gap-6 bg-gradient-to-br from-white via-white to-[#f47d1f]/[0.05]">
                <div className="space-y-3 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f47d1f]/10 text-[#f47d1f] text-xs font-bold">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Complete Performance Report</span>
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                      {currentReport.weekLabel}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Executive Summary & Delivered Outcomes
                  </h2>

                  <p className="text-slate-600 text-sm sm:text-[15px] leading-relaxed">
                    {currentReport.adminSummary ||
                      `This report provides a comprehensive summary of all strategic initiatives, technical deliverables, and growth milestones completed for ${
                        user.client?.name || "your business"
                      } during ${currentReport.weekLabel}.`}
                  </p>
                </div>

                {/* Report Metadata Box */}
                <div className="shrink-0 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 min-w-[230px] space-y-2.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Reporting Cycle
                    </p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {currentReport.weekLabel}
                    </p>
                  </div>
                  <div className="h-[1px] bg-slate-200/70" />
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Deliverables:</span>
                    <span className="font-extrabold text-[#f47d1f]">
                      {totalCompletedItems} Completed
                    </span>
                  </div>
                  {currentReport.publishedAt && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Published On:</span>
                      <span className="font-bold text-slate-800">
                        {new Date(currentReport.publishedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Top KPI Snapshot Strip */}
              {topHighlights.length > 0 && (
                <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-100 bg-slate-50/70 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/70">
                  {topHighlights.map((item, idx) => (
                    <div key={idx} className="p-5 sm:px-7">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#f47d1f]">
                        {item.dept}
                      </p>
                      <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                        {item.value}
                      </p>
                      <p className="text-xs font-semibold text-slate-600 mt-0.5">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 2. Period-over-Period Growth Chart (Shown when 2+ reports exist) */}
            {chartData.length > 1 && (
              <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.03)] print:hidden">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <div className="flex items-center gap-2 text-[#f47d1f] text-xs font-bold uppercase tracking-wider">
                      <TrendingUp className="w-4 h-4" />
                      <span>Growth Trajectory</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                      Report-over-Report Performance Comparison
                    </h3>
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="orangeFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f47d1f" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#f47d1f" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="week" tick={{ fontSize: 12, fill: "#64748b" }} />
                      <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#ffffff",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="Leads"
                        stroke="#f47d1f"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#orangeFill)"
                      />
                      <Area
                        type="monotone"
                        dataKey="Organic Clicks"
                        stroke="#0f172a"
                        strokeWidth={2}
                        fillOpacity={0}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            {/* 3. Service Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "ALL", label: "Full Report (All Services)" },
                  { id: "WEB_DEV", label: "Website Development" },
                  { id: "SEO", label: "SEO & Search Visibility" },
                  { id: "PAID_ADS", label: "Google & Meta Ads" },
                  { id: "SOCIAL_MEDIA", label: "Social Media" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeTab === tab.id
                        ? "bg-[#f47d1f] text-white shadow-md shadow-[#f47d1f]/25"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-[#f47d1f]/50 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#f47d1f]" />
                {visibleSections.length} Active{" "}
                {visibleSections.length === 1 ? "Department" : "Departments"}
              </span>
            </div>

            {/* 4. Full Detailed Report Cards (Cohesive Deliverables Without Day/Date Tags) */}
            <div className="space-y-6">
              {visibleSections.map((sec: any) => {
                const meta = DEPARTMENT_META[sec.department] || {
                  title: sec.department.replace("_", " "),
                  subtitle: "Delivered milestones & performance outcomes",
                  impactNote: "Executed to drive measurable business growth.",
                  icon: Layers,
                  badgeBg: "bg-slate-100 border-slate-200",
                  badgeText: "text-slate-700",
                };
                const DeptIcon = meta.icon;

                let parsedMetrics: Record<string, string> = {};
                try {
                  parsedMetrics = JSON.parse(sec.metricsJson || "{}");
                } catch {}

                const deliverables = formatWeeklyDeliverables(sec.workDone);
                const { images, links } = extractProofAssets(sec.proofLinks);

                return (
                  <article
                    key={sec.id}
                    className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_8px_30px_rgb(0,0,0,0.03)] overflow-hidden"
                  >
                    {/* Department Header Banner */}
                    <div className="p-6 sm:px-8 sm:py-6 border-b border-slate-100 flex flex-wrap items-start justify-between gap-4 bg-gradient-to-r from-white to-slate-50/70">
                      <div className="flex items-start gap-4">
                        <div
                          className={`p-3.5 rounded-2xl border ${meta.badgeBg} ${meta.badgeText} shrink-0`}
                        >
                          <DeptIcon className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                            {meta.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            {meta.subtitle}
                          </p>
                          <p className="text-xs font-medium text-[#f47d1f] mt-1.5">
                            {meta.impactNote}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-xs font-bold shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Quality Approved
                      </span>
                    </div>

                    <div className="p-6 sm:p-8 space-y-7">
                      {/* Key Metrics Row */}
                      {Object.keys(parsedMetrics).length > 0 && (
                        <div>
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                            Key Performance Indicators (KPIs)
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                            {Object.entries(parsedMetrics).map(([k, v]) => (
                              <div
                                key={k}
                                className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                              >
                                <p className="text-xs font-semibold text-slate-500">
                                  {METRIC_LABELS[k] || k}
                                </p>
                                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                                  {String(v)}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Cohesive Deliverables Checklist */}
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                          Completed Deliverables & Work Breakdown ({currentReport.weekLabel})
                        </h4>
                        <div className="p-5 rounded-2xl bg-[#f47d1f]/[0.03] border border-[#f47d1f]/15 space-y-3">
                          {deliverables.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-3 text-sm sm:text-[15px] text-slate-800 leading-relaxed"
                            >
                              <span className="mt-1 w-5 h-5 rounded-full bg-[#f47d1f]/15 text-[#f47d1f] flex items-center justify-center shrink-0">
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              </span>
                              <span>{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Visual Proof Gallery & Live Deliverable Links */}
                      {(images.length > 0 || links.length > 0) && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-1">
                          {images.length > 0 && (
                            <div
                              className={
                                links.length > 0 ? "lg:col-span-8" : "lg:col-span-12"
                              }
                            >
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                                <ImageIcon className="w-3.5 h-3.5 text-[#f47d1f]" />
                                <span>
                                  Verified Work Proof & Screenshots (Click Any Image to Enlarge)
                                </span>
                              </h4>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {images.map((imgUrl, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setLightboxImage(imgUrl)}
                                    className="group relative aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#f47d1f]"
                                  >
                                    <img
                                      src={imgUrl}
                                      alt={`Verified Proof ${idx + 1}`}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/35 transition flex items-center justify-center">
                                      <span className="opacity-0 group-hover:opacity-100 px-3 py-1 rounded-lg bg-white/95 text-slate-900 text-[11px] font-bold shadow">
                                        Inspect Full Size
                                      </span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {links.length > 0 && (
                            <div
                              className={
                                images.length > 0 ? "lg:col-span-4" : "lg:col-span-12"
                              }
                            >
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                                Live URLs & Reference Links
                              </h4>
                              <div className="space-y-2">
                                {links.map((url, idx) => {
                                  const fullUrl = url.startsWith("http")
                                    ? url
                                    : `https://${url}`;
                                  return (
                                    <a
                                      key={idx}
                                      href={fullUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-50 hover:bg-[#f47d1f]/10 border border-slate-200 hover:border-[#f47d1f]/40 text-xs font-bold text-slate-800 hover:text-[#f47d1f] transition"
                                    >
                                      <span className="inline-flex items-center gap-2 truncate">
                                        <ExternalLink className="w-4 h-4 text-[#f47d1f] shrink-0" />
                                        <span className="truncate">{url}</span>
                                      </span>
                                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                                    </a>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Strategic Action Plan for Upcoming Cycle */}
                    {sec.nextWeekPlan && (
                      <div className="px-6 sm:px-8 py-5 bg-slate-50 border-t border-slate-100 flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-[#f47d1f]/10 text-[#f47d1f] shrink-0 mt-0.5">
                          <Target className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#f47d1f]">
                            Strategic Focus for Next Cycle
                          </p>
                          <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                            {sec.nextWeekPlan}
                          </p>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>

      {/* Full-Screen Image Lightbox Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-700">
                Verified Work Proof Preview
              </span>
              <button
                onClick={() => setLightboxImage(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[80vh]">
              <img
                src={lightboxImage}
                alt="Full Proof Preview"
                className="max-h-[80vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}