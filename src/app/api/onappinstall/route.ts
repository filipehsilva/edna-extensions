import { NextResponse } from "next/server";

export async function HEAD() {
  return NextResponse.json({ message: "OK" }, { status: 200 });
}

export async function POST() {
  // Redirect to installation page
  const appDomain = process.env.NEXT_PUBLIC_APP_DOMAIN || "https://localhost.ad24.com.br";
  const url = new URL("/onappinstall", appDomain);
  return NextResponse.redirect(url, 302);
}