import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "EMPLOYEE") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // 1. Update Employee Profile (Visible only to Employee & Admin)
  if (body.type === "UPDATE_PROFILE") {
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: body.name,
        jobTitle: body.jobTitle || null,
        avatarUrl: body.avatarUrl || null,
      },
    });
    return NextResponse.json({ success: true, user: updatedUser });
  }

  // 2. Add New Client with Selected Services & Auto-Assign to Employee
  if (body.type === "ADD_CLIENT") {
    const client = await prisma.client.create({
      data: {
        name: body.name,
        website: body.website || "",
        activeServices: body.activeServices, // e.g. "WEB_DEV,SEO,PAID_ADS,SOCIAL_MEDIA"
      },
    });

    // Automatically assign this client to the employee for their selected/default departments
    const assignDepts: string[] =
      body.assignDepartments && body.assignDepartments.length > 0
        ? body.assignDepartments
        : [user.department || "WEB_DEV"];

    for (const dept of assignDepts) {
      await prisma.clientAssignment.upsert({
        where: {
          userId_clientId_department: {
            userId: user.id,
            clientId: client.id,
            department: dept,
          },
        },
        update: {},
        create: {
          userId: user.id,
          clientId: client.id,
          department: dept,
        },
      });
    }

    return NextResponse.json({ success: true, client });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}