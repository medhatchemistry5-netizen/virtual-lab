import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/auth/adminSession";

export async function GET() {
  const cookieStore = await cookies();
  const authenticated = verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
  return NextResponse.json(
    { authenticated },
    { headers: { "Cache-Control": "no-store" } },
  );
}
