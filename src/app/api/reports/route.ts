import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const clientId = searchParams.get("clientId");

    if (user.role === "ADMIN") {
      const reports = await prisma.weeklyReport.findMany({
        where: clientId ? { clientId } : undefined,
        include: {
          client: true,
          sections: {
            include: {
              employee: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatarUrl: true,
                  jobTitle: true,
                  department: true,
                },
              },
            },
          },
        },
        orderBy: [{ createdAt: "desc" }],
      });
      return NextResponse.json({ user, reports });
    }

    if (user.role === "EMPLOYEE") {
      const assignedClientIds = user.assignedClients.map((a) => a.clientId);
      const reports = await prisma.weeklyReport.findMany({
        where: { clientId: { in: assignedClientIds } },
        include: {
          client: true,
          sections: true,
        },
        orderBy: [{ createdAt: "desc" }],
      });
      return NextResponse.json({ user, reports });
    }

    if (user.role === "CLIENT" && user.clientId) {
      const reports = await prisma.weeklyReport.findMany({
        where: {
          clientId: user.clientId,
          status: "PUBLISHED",
        },
        include: {
          client: true,
          sections: {
            where: { status: "APPROVED" },
          },
        },
        orderBy: [{ publishedAt: "desc" }, { weekNumber: "desc" }],
      });
      return NextResponse.json({ user, reports });
    }

    return NextResponse.json({ error: "Invalid role" }, { status: 403 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to load reports" },
      { status: 500 }
    );
  }
}

// Appends every submitted entry cleanly so even if 9 or 10+ days pass, nothing is overwritten
function appendWorkEntries(existingWork: string, newEntry: string) {
  const existingLines = existingWork
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const newLines = newEntry
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of newLines) {
    if (!existingLines.includes(line)) {
      existingLines.push(line);
    }
  }

  return existingLines.join("\n");
}

function formatShortDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { action } = body;

    // 1. EMPLOYEE: Collects all work continuously into the current active (unpublished) report cycle
    if (action === "EMPLOYEE_SUBMIT" && user.role === "EMPLOYEE") {
      const {
        clientId,
        weekLabel,
        department,
        metricsJson,
        workDone,
        nextWeekPlan,
        proofLinks,
      } = body;

      if (!clientId || !department || !workDone) {
        return NextResponse.json(
          { error: "Client, Department, and Work Done are required." },
          { status: 400 }
        );
      }

      // Find the latest report for this client
      const latestReport = await prisma.weeklyReport.findFirst({
        where: { clientId },
        orderBy: { weekNumber: "desc" },
      });

      let activeReport = latestReport;

      // If there is NO report yet, OR the latest report was ALREADY PUBLISHED,
      // automatically start the next reporting cycle (Report #2, #3, etc.)
      if (!activeReport || activeReport.status === "PUBLISHED") {
        const nextCycleNumber = (latestReport?.weekNumber || 0) + 1;
        const startDate = latestReport?.publishedAt
          ? new Date(latestReport.publishedAt)
          : new Date();

        activeReport = await prisma.weeklyReport.create({
          data: {
            clientId,
            weekNumber: nextCycleNumber,
            weekLabel:
              weekLabel || `Report #${nextCycleNumber} (${formatShortDate(startDate)} – Present)`,
            status: "PENDING_REVIEW",
          },
        });
      } else {
        // Keep collecting into the current unpublished cycle
        activeReport = await prisma.weeklyReport.update({
          where: { id: activeReport.id },
          data: { status: "PENDING_REVIEW" },
        });
      }

      const existingSection = await prisma.reportSection.findUnique({
        where: {
          reportId_department: { reportId: activeReport.id, department },
        },
      });

      // Stamp the exact date on each entry so even across 10+ days every day is preserved
      const todayStamp = new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const stampedWork = `[${todayStamp}] ${workDone}`;

      const mergedWorkDone = existingSection
        ? appendWorkEntries(existingSection.workDone, stampedWork)
        : stampedWork;

      const mergedProofs = [existingSection?.proofLinks, proofLinks]
        .filter(Boolean)
        .join("\n");

      let mergedMetrics = metricsJson || {};
      if (existingSection?.metricsJson) {
        try {
          const oldM = JSON.parse(existingSection.metricsJson);
          mergedMetrics = { ...oldM, ...mergedMetrics };
        } catch {}
      }

      const section = await prisma.reportSection.upsert({
        where: {
          reportId_department: { reportId: activeReport.id, department },
        },
        update: {
          metricsJson: JSON.stringify(mergedMetrics),
          workDone: mergedWorkDone,
          nextWeekPlan: nextWeekPlan || existingSection?.nextWeekPlan || "",
          proofLinks: mergedProofs,
          status: "PENDING_REVIEW",
          employeeId: user.id,
        },
        create: {
          reportId: activeReport.id,
          department,
          metricsJson: JSON.stringify(mergedMetrics),
          workDone: mergedWorkDone,
          nextWeekPlan: nextWeekPlan || "",
          proofLinks: mergedProofs,
          status: "PENDING_REVIEW",
          employeeId: user.id,
        },
      });

      return NextResponse.json({ success: true, report: activeReport, section });
    }

    // 2. ADMIN: Edit & Approve / Request Revision on a Section
    if (action === "ADMIN_UPDATE_SECTION" && user.role === "ADMIN") {
      const {
        sectionId,
        workDone,
        nextWeekPlan,
        proofLinks,
        metricsJson,
        status,
        adminNote,
      } = body;

      const updated = await prisma.reportSection.update({
        where: { id: sectionId },
        data: {
          workDone,
          nextWeekPlan,
          proofLinks,
          metricsJson:
            typeof metricsJson === "string" ? metricsJson : JSON.stringify(metricsJson),
          status,
          adminNote: adminNote || null,
        },
      });

      return NextResponse.json({ success: true, section: updated });
    }

    // 3. ADMIN: Publish Report — Auto-calculates exact days since last publish & collects all work up to today
    if (action === "ADMIN_PUBLISH_REPORT" && user.role === "ADMIN") {
      const { reportId, adminSummary } = body;

      const targetReport = await prisma.weeklyReport.findUnique({
        where: { id: reportId },
      });

      if (!targetReport) {
        return NextResponse.json({ error: "Report not found" }, { status: 404 });
      }

      // Find the previous published report for this client to check when it was last published
      const previousPublished = await prisma.weeklyReport.findFirst({
        where: {
          clientId: targetReport.clientId,
          status: "PUBLISHED",
          id: { not: reportId },
        },
        orderBy: { publishedAt: "desc" },
      });

      const now = new Date();
      const startDate = previousPublished?.publishedAt
        ? new Date(previousPublished.publishedAt)
        : new Date(targetReport.createdAt);

      const diffMs = Math.max(0, now.getTime() - startDate.getTime());
      const elapsedDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

      const smartPeriodLabel = `${formatShortDate(startDate)} – ${formatShortDate(
        now
      )} (${elapsedDays}-Day Complete Report)`;

      // Also auto-approve any remaining pending sections in this collected batch so nothing is left behind
      await prisma.reportSection.updateMany({
        where: {
          reportId,
          status: "PENDING_REVIEW",
        },
        data: { status: "APPROVED" },
      });

      const published = await prisma.weeklyReport.update({
        where: { id: reportId },
        data: {
          status: "PUBLISHED",
          weekLabel: smartPeriodLabel,
          adminSummary:
            adminSummary?.trim() ||
            `Complete ${elapsedDays}-day performance and deliverable summary covering all work completed from ${formatShortDate(
              startDate
            )} to ${formatShortDate(now)}.`,
          publishedAt: now,
        },
      });

      return NextResponse.json({
        success: true,
        report: published,
        elapsedDays,
      });
    }

    // 4. ADMIN: Delete an entire Weekly Report
    if (action === "ADMIN_DELETE_REPORT" && user.role === "ADMIN") {
      await prisma.weeklyReport.delete({
        where: { id: body.reportId },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Database error while saving report" },
      { status: 500 }
    );
  }
}