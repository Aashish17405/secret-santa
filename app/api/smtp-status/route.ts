import { connection } from "next/server";
import { getEnvSmtpStatus } from "@/lib/gmail-smtp";

export async function GET() {
  await connection();
  const status = getEnvSmtpStatus();
  return Response.json(status, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
