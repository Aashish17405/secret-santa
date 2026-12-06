export interface ParticipantInput {
  id: string;
  name: string;
  email: string;
}

export interface RowValidationError {
  nameError?: string;
  emailError?: string;
}

export interface ValidationChecks {
  minimumCountMet: boolean;
  allNamesPresent: boolean;
  allNamesUnique: boolean;
  allEmailsValid: boolean;
  allEmailsUnique: boolean;
}

export interface ParticipantValidationResult {
  isValid: boolean;
  participantCount: number;
  globalErrors: string[];
  rowErrors: Record<string, RowValidationError>;
  checks: ValidationChecks;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized || normalized.length > 254) {
    return false;
  }
  return EMAIL_REGEX.test(normalized);
}

/**
 * Validates the full roster of Secret Santa participants before any draw or email dispatch.
 * Ensures >= 3 participants (required for secrecy), valid emails, and strict uniqueness
 * of both emails and display names so nobody is omitted or tagged twice.
 */
export function validateParticipants(
  participants: ParticipantInput[]
): ParticipantValidationResult {
  const rowErrors: Record<string, RowValidationError> = {};
  const globalErrors: string[] = [];

  const emailCounts = new Map<string, string[]>();
  const nameCounts = new Map<string, string[]>();

  let allNamesPresent = participants.length > 0;
  let allEmailsValid = participants.length > 0;

  for (const participant of participants) {
    const cleanName = normalizeName(participant.name);
    const cleanEmail = normalizeEmail(participant.email);
    const errors: RowValidationError = {};

    if (!cleanName) {
      errors.nameError = "Enter a participant name.";
      allNamesPresent = false;
    } else if (cleanName.length < 2) {
      errors.nameError = "Name must be at least 2 characters.";
      allNamesPresent = false;
    } else if (cleanName.length > 80) {
      errors.nameError = "Name must be 80 characters or fewer.";
      allNamesPresent = false;
    } else {
      const key = cleanName.toLowerCase();
      const existing = nameCounts.get(key) ?? [];
      existing.push(participant.id);
      nameCounts.set(key, existing);
    }

    if (!cleanEmail) {
      errors.emailError = "Enter a Gmail or email address.";
      allEmailsValid = false;
    } else if (!isValidEmail(cleanEmail)) {
      errors.emailError = "Enter a valid email address.";
      allEmailsValid = false;
    } else {
      const existing = emailCounts.get(cleanEmail) ?? [];
      existing.push(participant.id);
      emailCounts.set(cleanEmail, existing);
    }

    if (errors.nameError || errors.emailError) {
      rowErrors[participant.id] = errors;
    }
  }

  let allEmailsUnique = true;
  for (const [email, ids] of emailCounts.entries()) {
    if (ids.length > 1) {
      allEmailsUnique = false;
      for (const id of ids) {
        rowErrors[id] = {
          ...rowErrors[id],
          emailError: `Duplicate email "${email}" — each participant must have a unique email.`,
        };
      }
    }
  }

  let allNamesUnique = true;
  for (const [, ids] of nameCounts.entries()) {
    if (ids.length > 1) {
      allNamesUnique = false;
      for (const id of ids) {
        rowErrors[id] = {
          ...rowErrors[id],
          nameError:
            "Duplicate name — add a surname or initial so gift tags stay unambiguous.",
        };
      }
    }
  }

  const minimumCountMet = participants.length >= 3;
  if (!minimumCountMet) {
    globalErrors.push(
      participants.length === 0
        ? "Add at least 3 participants to start a Secret Santa draw."
        : `Add ${3 - participants.length} more participant${3 - participants.length === 1 ? "" : "s"} (minimum 3 needed so pairings stay secret).`
    );
  }

  if (!allEmailsUnique) {
    globalErrors.push(
      "Duplicate email addresses detected — one person cannot be entered twice."
    );
  }

  if (!allNamesUnique) {
    globalErrors.push(
      "Duplicate participant names detected — differentiate matching names."
    );
  }

  const checks: ValidationChecks = {
    minimumCountMet,
    allNamesPresent,
    allNamesUnique,
    allEmailsValid,
    allEmailsUnique,
  };

  const isValid =
    minimumCountMet &&
    allNamesPresent &&
    allNamesUnique &&
    allEmailsValid &&
    allEmailsUnique &&
    Object.keys(rowErrors).length === 0;

  return {
    isValid,
    participantCount: participants.length,
    globalErrors,
    rowErrors,
    checks,
  };
}

/**
 * Parses pasted lines like "Clara Oswald, clara@gmail.com" or "Clara <clara@gmail.com>"
 * into participant drafts for quick roster import.
 */
export function parseBulkParticipants(
  rawText: string
): Array<{ name: string; email: string }> {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: Array<{ name: string; email: string }> = [];

  for (const line of lines) {
    // Pattern 1: Name <email@domain.com>
    const angleMatch = line.match(/^(.+?)\s*<([^<>\s]+@[^<>\s]+)>$/);
    if (angleMatch) {
      parsed.push({
        name: normalizeName(angleMatch[1].replace(/^["']|["']$/g, "")),
        email: normalizeEmail(angleMatch[2]),
      });
      continue;
    }

    // Pattern 2: Delimited by comma, semicolon, pipe, or tab
    const parts = line.split(/[,;\t|]/).map((part) => part.trim());
    if (parts.length >= 2) {
      const emailPart = parts.find((part) => isValidEmail(part));
      const namePart = parts.find((part) => part !== emailPart);
      if (emailPart && namePart) {
        parsed.push({
          name: normalizeName(namePart.replace(/^["']|["']$/g, "")),
          email: normalizeEmail(emailPart),
        });
        continue;
      }
    }

    // Pattern 3: Space-separated with email at the end
    const spaceMatch = line.match(/^(.+?)\s+([^\s]+@[^\s]+\.[^\s]{2,})$/);
    if (spaceMatch) {
      parsed.push({
        name: normalizeName(spaceMatch[1]),
        email: normalizeEmail(spaceMatch[2]),
      });
    }
  }

  return parsed;
}
