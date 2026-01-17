import { NextRequest, NextResponse } from "next/server";
import { B24Hook, LoggerBrowser, Result } from "@bitrix24/b24jssdk";

export async function POST(request: NextRequest) {
  const formData = await request.formData();

  // Obter dados do webhook
  const domain = formData.get("auth[domain]") as string;
  const userId = formData.get("auth[user_id]") as string;

  const $logger = LoggerBrowser.build(
    "edna-extensions",
    process.env.NODE_ENV === "development",
  );

  const $b24 = new B24Hook({
    b24Url: `https://${domain}`,
    userId: Number(userId),
    secret: "NLqTEtzM5gZmKIZPJrvk0KWpJ3iCcJeeRA2trjttNRPTty9me0",
  });
}
