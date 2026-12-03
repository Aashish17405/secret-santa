function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface SecretSantaEmailOptions {
  giverName: string;
  receiverName: string;
  eventTitle?: string;
  budgetNote?: string;
  personalNote?: string;
}

/**
 * Generates an inline-styled, Gmail-compatible festive HTML & plain-text email
 * revealing ONLY the recipient's name to the assigned Secret Santa.
 */
export function buildSecretSantaEmail({
  giverName,
  receiverName,
  eventTitle,
  budgetNote,
  personalNote,
}: SecretSantaEmailOptions): { subject: string; text: string; html: string } {
  const safeTitle = (eventTitle ?? "").trim() || "Secret Santa 2026";
  const safeBudget = (budgetNote ?? "").trim();
  const safeNote = (personalNote ?? "").trim();

  const subject = `🎄 ${safeTitle} — Your Secret Gift Recipient Awaits`;

  const textLines = [
    `Hello ${giverName},`,
    "",
    `The Yuletide draw for "${safeTitle}" is sealed!`,
    "",
    `You are the Secret Santa for: ${receiverName}`,
    "",
  ];

  if (safeBudget) {
    textLines.push(`Suggested Gift Budget: ${safeBudget}`);
  }
  if (safeNote) {
    textLines.push(`Note from the organizer: ${safeNote}`);
  }

  textLines.push(
    "",
    "Shhh... This match was generated ephemerally and has not been stored anywhere. Only you know who you are gifting!",
    "",
    "Warmest holiday wishes!"
  );

  const escapedGiver = escapeHtml(giverName);
  const escapedReceiver = escapeHtml(receiverName);
  const escapedTitle = escapeHtml(safeTitle);
  const escapedBudget = safeBudget ? escapeHtml(safeBudget) : "";
  const escapedNote = safeNote ? escapeHtml(safeNote).replace(/\r?\n/g, "<br />") : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapedTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#07130e;font-family:Georgia,'Times New Roman',serif;color:#f6efe2;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#07130e;padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#0d2018;border:1px solid #8a6d3b;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;text-align:center;border-bottom:1px solid rgba(212,175,106,0.25);background:linear-gradient(180deg,#11291f 0%,#0d2018 100%);">
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d4af6a;margin-bottom:8px;">
                &#10052; Sealed Holiday Dispatch &#10052;
              </div>
              <h1 style="margin:0;font-size:28px;line-height:1.2;font-weight:normal;color:#fbf6ec;">
                ${escapedTitle}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 18px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#dfd6c5;">
                Dear <strong style="color:#fbf6ec;">${escapedGiver}</strong>,
              </p>
              <p style="margin:0 0 24px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#c9bfae;">
                The sleigh bells have rung and the names have been drawn. Keep this envelope strictly confidential — you have been chosen as the Secret Santa for:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
                <tr>
                  <td style="background-color:#132c21;border:1px solid #d4af6a;border-radius:12px;padding:24px 20px;text-align:center;">
                    <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#d4af6a;margin-bottom:8px;">
                      Your Gift Recipient
                    </div>
                    <div style="font-size:32px;line-height:1.2;color:#fbf6ec;font-weight:bold;letter-spacing:0.3px;">
                      ${escapedReceiver}
                    </div>
                    <div style="margin-top:12px;display:inline-block;padding:4px 12px;border-radius:999px;background-color:#8b1a22;color:#fbf6ec;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;">
                      Top Secret &bull; For Your Eyes Only
                    </div>
                  </td>
                </tr>
              </table>

              ${
                escapedBudget || escapedNote
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;background-color:rgba(255,255,255,0.03);border-left:3px solid #d4af6a;border-radius:4px;">
                      <tr>
                        <td style="padding:14px 16px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#dfd6c5;">
                          ${
                            escapedBudget
                              ? `<div style="margin-bottom:${escapedNote ? "8px" : "0"};"><strong style="color:#d4af6a;">Gift Budget:</strong> ${escapedBudget}</div>`
                              : ""
                          }
                          ${
                            escapedNote
                              ? `<div><strong style="color:#d4af6a;">Organizer's Note:</strong><br/>${escapedNote}</div>`
                              : ""
                          }
                        </td>
                      </tr>
                    </table>`
                  : ""
              }

              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:#93a69c;">
                &#128274; Zero-storage guarantee: pairings were drawn in ephemeral memory and discarded immediately after sending. Even the organizer cannot view who matched with whom.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;text-align:center;border-top:1px solid rgba(212,175,106,0.2);font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#8aa094;">
              Happy Holidays &amp; Happy Gifting &#127873;
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject,
    text: textLines.join("\n"),
    html,
  };
}
