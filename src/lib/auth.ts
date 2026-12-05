import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const SECRET = process.env.JWT_SECRET || "saleswaly-super-secret-key-2026";

export async function signToken(payload: {
  userId: string;
  role: string;
  clientId?: string | null;
}) {
  const data = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(data)
    .digest("base64url");

  return `${data}.${sig}`;
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("sw_token")?.value;
    if (!token) return null;

    const [data, sig] = token.split(".");
    if (!data || !sig) return null;

    const expectedSig = crypto
      .createHmac("sha256", SECRET)
      .update(data)
      .digest("base64url");

    if (sig !== expectedSig) return null;

    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf-8"));
    if (payload.exp && Date.now() > payload.exp) return null;

    return await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        client: true,
        assignedClients: {
          include: { client: true },
        },
      },
    });
  } catch {
    return null;
  }
}