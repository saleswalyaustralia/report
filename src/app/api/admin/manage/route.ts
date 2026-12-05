import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const clients = await prisma.client.findMany({
    include: {
      assignments: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true,
              avatarUrl: true,
              jobTitle: true,
            },
          },
        },
      },
      users: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const users = await prisma.user.findMany({
    include: { client: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ clients, users });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // 1. Create New Client
  if (body.type === "CREATE_CLIENT") {
    const client = await prisma.client.create({
      data: {
        name: body.name.trim(),
        website: body.website?.trim() || "",
        activeServices: body.activeServices,
      },
    });
    return NextResponse.json({ success: true, client });
  }

  // 2. Delete Client (and cascade its assignments & reports)
  if (body.type === "DELETE_CLIENT") {
    await prisma.client.delete({
      where: { id: body.clientId },
    });
    return NextResponse.json({ success: true });
  }

  // 3. Create Employee or Client Login with Admin-Chosen Email & Password
  if (body.type === "CREATE_USER") {
    if (!body.password || body.password.length < 4) {
      return NextResponse.json(
        { error: "Password must be at least 4 characters" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase().trim() },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(body.password, 10);
    const newUser = await prisma.user.create({
      data: {
        name: body.name.trim(),
        email: body.email.toLowerCase().trim(),
        password: hashedPassword,
        role: body.role, // "EMPLOYEE" | "CLIENT"
        department: body.role === "EMPLOYEE" ? body.department : null,
        jobTitle: body.role === "EMPLOYEE" ? body.jobTitle?.trim() || null : null,
        clientId: body.role === "CLIENT" ? body.clientId : null,
        isApproved: true,
      },
    });
    return NextResponse.json({ success: true, user: newUser });
  }

  // 4. Reset Password for any Employee or Client
  if (body.type === "RESET_PASSWORD") {
    const hashedPassword = await bcrypt.hash(body.newPassword, 10);
    await prisma.user.update({
      where: { id: body.userId },
      data: { password: hashedPassword },
    });
    return NextResponse.json({ success: true });
  }

  // 5. Remove / Delete User (Employee or Client account)
  if (body.type === "DELETE_USER") {
    if (body.userId === user.id) {
      return NextResponse.json(
        { error: "You cannot delete your own Admin account" },
        { status: 400 }
      );
    }
    await prisma.user.delete({
      where: { id: body.userId },
    });
    return NextResponse.json({ success: true });
  }

  // 6. Assign Employee to Client + Department Role
  if (body.type === "ASSIGN_EMPLOYEE") {
    const assignment = await prisma.clientAssignment.upsert({
      where: {
        userId_clientId_department: {
          userId: body.userId,
          clientId: body.clientId,
          department: body.department,
        },
      },
      update: {},
      create: {
        userId: body.userId,
        clientId: body.clientId,
        department: body.department,
      },
    });
    return NextResponse.json({ success: true, assignment });
  }

  // 7. Remove Employee Assignment from a Client
  if (body.type === "REMOVE_ASSIGNMENT") {
    await prisma.clientAssignment.delete({
      where: { id: body.assignmentId },
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}