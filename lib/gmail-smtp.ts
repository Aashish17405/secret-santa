import nodemailer, { type Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { isValidEmail, normalizeEmail } from "./validation";

export interface SmtpCredentials {
  user: string;
  pass: string;
  source: "form" | "env";
}

export function maskEmail(email: string): string {
  const normalized = normalizeEmail(email);
  const [local, domain] = normalized.split("@");
  if (!local || !domain) {
    return "***";
  }
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function getEnvSmtpStatus(): { envConfigured: boolean; maskedEmail?: string } {
  const user = process.env.GMAIL_USER?.trim() ?? "";
  const pass = (process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s+/g, "");
  if (user && pass && isValidEmail(user)) {
    return { envConfigured: true, maskedEmail: maskEmail(user) };
  }
  return { envConfigured: false };
}

export function resolveSmtpCredentials(input?: {
  gmailUser?: string;
  gmailAppPassword?: string;
}): SmtpCredentials {
  const formUser = normalizeEmail(input?.gmailUser ?? "");
  const formPass = (input?.gmailAppPassword ?? "").replace(/\s+/g, "");

  if (formUser && formPass) {
    if (!isValidEmail(formUser)) {
      throw new Error("Sender Gmail address is not a valid email.");
    }
    return { user: formUser, pass: formPass, source: "form" };
  }

  if (formUser && !formPass) {
    throw new Error(
      "Enter your 16-character Google App Password for the specified Gmail address."
    );
  }
  if (!formUser && formPass) {
    throw new Error("Enter the Gmail address matching your Google App Password.");
  }

  const envUser = normalizeEmail(process.env.GMAIL_USER ?? "");
  const envPass = (process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s+/g, "");
  if (envUser && envPass && isValidEmail(envUser)) {
    return { user: envUser, pass: envPass, source: "env" };
  }

  throw new Error(
    "Gmail SMTP credentials are required. Enter your Gmail address and Google App Password."
  );
}

export function createGmailTransporter(
  creds: SmtpCredentials
): Transporter<SMTPTransport.SentMessageInfo> {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
    auth: {
      user: creds.user,
      pass: creds.pass,
    },
  });
}

export function formatSmtpError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (
    message.includes("535") ||
    message.toLowerCase().includes("invalid login") ||
    message.toLowerCase().includes("username and password not accepted")
  ) {
    return "Gmail rejected the login. Make sure 2-Step Verification is enabled and you are using a 16-character Google App Password (not your regular Gmail password).";
  }
  if (
    message.toLowerCase().includes("econnrefused") ||
    message.toLowerCase().includes("etimedout")
  ) {
    return "Could not reach smtp.gmail.com on port 465. Check your network or firewall settings.";
  }
  return message;
}
