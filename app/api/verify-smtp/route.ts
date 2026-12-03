import { z } from "zod";
import {
  createGmailTransporter,
  formatSmtpError,
  maskEmail,
  resolveSmtpCredentials,
} from "@/lib/gmail-smtp";

const verifySchema = z.object({
  gmailUser: z.string().optional(),
  gmailAppPassword: z.string().optional(),
});

export async function POST(request: Request) {
  let transporter: ReturnType<typeof createGmailTransporter> | null = null;
  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { ok: false, error: "Invalid SMTP verification request payload." },
        { status: 400 }
      );
    }

    const creds = resolveSmtpCredentials(parsed.data);
    transporter = createGmailTransporter(creds);
    await transporter.verify();

    return Response.json(
      {
        ok: true,
        maskedEmail: maskEmail(creds.user),
        source: creds.source,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    return Response.json(
      { ok: false, error: formatSmtpError(err) },
      { status: 400, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } finally {
    transporter?.close();
  }
}
