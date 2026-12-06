import { z } from "zod";
import { buildSecretSantaEmail } from "@/lib/email-template";
import {
  createGmailTransporter,
  formatSmtpError,
  maskEmail,
  resolveSmtpCredentials,
} from "@/lib/gmail-smtp";
import {
  auditAssignmentsBeforeSend,
  auditDispatchAfterSend,
  generateSecretSantaAssignments,
  scrubEphemeralData,
  type DispatchAttempt,
  type SantaAssignment,
} from "@/lib/secret-santa";
import { validateParticipants } from "@/lib/validation";

const participantSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  email: z.string().min(3).max(254),
});

const sendSantaSchema = z.object({
  participants: z.array(participantSchema).min(3).max(200),
  smtp: z
    .object({
      gmailUser: z.string().optional(),
      gmailAppPassword: z.string().optional(),
    })
    .optional(),
  eventTitle: z.string().max(100).optional(),
  budgetNote: z.string().max(80).optional(),
  personalNote: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  let transporter: ReturnType<typeof createGmailTransporter> | null = null;
  let assignments: SantaAssignment[] = [];
  const attempts: DispatchAttempt[] = [];

  try {
    const rawBody = await request.json();
    const parsed = sendSantaSchema.safeParse(rawBody);

    if (!parsed.success) {
      return Response.json(
        {
          ok: false,
          error:
            "Invalid request. Ensure at least 3 participants with valid names and email addresses.",
        },
        { status: 400, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    const { participants, smtp, eventTitle, budgetNote, personalNote } = parsed.data;

    // Step 1: Pre-draw roster validation (uniqueness + completeness)
    const rosterValidation = validateParticipants(participants);
    if (!rosterValidation.isValid) {
      return Response.json(
        {
          ok: false,
          error:
            rosterValidation.globalErrors[0] ?? "Participant list failed validation.",
          validation: rosterValidation,
        },
        { status: 400, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    // Step 2: Verify Gmail SMTP credentials BEFORE generating or dispatching anything
    const creds = resolveSmtpCredentials(smtp);
    transporter = createGmailTransporter(creds);
    try {
      await transporter.verify();
    } catch (smtpErr) {
      return Response.json(
        {
          ok: false,
          error: formatSmtpError(smtpErr),
        },
        { status: 401, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    // Step 3: Ephemeral draw + strict Pre-Send Mathematical Audit
    assignments = generateSecretSantaAssignments(participants);
    const preSendAudit = auditAssignmentsBeforeSend(participants, assignments);

    if (!preSendAudit.passed) {
      return Response.json(
        {
          ok: false,
          error: "Pre-send integrity audit failed. Zero emails were sent.",
          preSendAudit,
        },
        { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    // Step 4: Dispatch confidential Gmail messages one per participant.
    // Never log or return giver -> receiver pairings.
    for (const pair of assignments) {
      const emailContent = buildSecretSantaEmail({
        giverName: pair.giver.name,
        receiverName: pair.receiver.name,
        eventTitle,
        budgetNote,
        personalNote,
      });

      try {
        const info = await transporter.sendMail({
          from: `"${(eventTitle ?? "").trim() || "Secret Santa"}" <${creds.user}>`,
          to: pair.giver.email,
          subject: emailContent.subject,
          text: emailContent.text,
          html: emailContent.html,
        });

        const acceptedList = (info.accepted ?? []).map((entry: unknown) =>
          String(entry).toLowerCase()
        );
        const wasAccepted =
          acceptedList.length === 0 ||
          acceptedList.includes(pair.giver.email.toLowerCase());

        attempts.push({
          giverId: pair.giver.id,
          giverName: pair.giver.name,
          giverEmail: pair.giver.email,
          receiverEmail: pair.receiver.email,
          sent: wasAccepted,
          messageId: info.messageId,
          error: wasAccepted
            ? undefined
            : "Recipient address was rejected by Gmail SMTP.",
        });
      } catch (sendErr) {
        attempts.push({
          giverId: pair.giver.id,
          giverName: pair.giver.name,
          giverEmail: pair.giver.email,
          receiverEmail: pair.receiver.email,
          sent: false,
          error: formatSmtpError(sendErr),
        });
      }
    }

    // Step 5: Post-Send Blind Integrity Audit (never exposes any receiver identity)
    const { audit: postSendAudit, statuses } = auditDispatchAfterSend(
      participants,
      attempts
    );

    return Response.json(
      {
        ok: postSendAudit.passed,
        senderMasked: maskEmail(creds.user),
        preSendAudit,
        postSendAudit,
        statuses,
        dispatchedAt: new Date().toISOString(),
      },
      {
        status: postSendAudit.passed ? 200 : 207,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    return Response.json(
      {
        ok: false,
        error: formatSmtpError(err),
      },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } finally {
    transporter?.close();
    scrubEphemeralData(assignments, attempts);
  }
}
