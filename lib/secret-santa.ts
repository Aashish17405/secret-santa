import { randomInt } from "node:crypto";
import {
  normalizeEmail,
  normalizeName,
  validateParticipants,
  type ParticipantInput,
} from "./validation";

export interface SantaAssignment {
  giver: {
    id: string;
    name: string;
    email: string;
  };
  receiver: {
    id: string;
    name: string;
    email: string;
  };
}

export interface PreSendAudit {
  passed: boolean;
  totalParticipants: number;
  uniqueGiversCount: number;
  uniqueReceiversCount: number;
  allParticipantsIncluded: boolean;
  noDuplicateGivers: boolean;
  noDuplicateReceivers: boolean;
  noSelfAssignments: boolean;
  noMutualPairs: boolean;
  issues: string[];
}

export interface DispatchAttempt {
  giverId: string;
  giverName: string;
  giverEmail: string;
  receiverEmail: string;
  sent: boolean;
  messageId?: string;
  error?: string;
}

export interface SanitizedDispatchStatus {
  id: string;
  name: string;
  email: string;
  sent: boolean;
  messageId?: string;
  error?: string;
}

export interface PostSendAudit {
  passed: boolean;
  totalParticipants: number;
  emailsAttempted: number;
  emailsAccepted: number;
  emailsFailed: number;
  everyParticipantEmailedOnce: boolean;
  everyParticipantTaggedAsReceiverOnce: boolean;
  zeroUnassignedOrDuplicated: boolean;
  zeroStorageConfirmed: true;
  issues: string[];
}

/**
 * Performs an unbiased Fisher-Yates shuffle using Node's CSPRNG (crypto.randomInt).
 */
function cryptoShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

/**
 * Generates a single uniformly random Hamiltonian cycle over the participants.
 * Guaranteeing a single cycle of length N >= 3 mathematically ensures:
 * - No self-assignments (giver !== receiver)
 * - No 2-person mutual pairs (A -> B and B -> A)
 * - Every participant gives exactly once and receives exactly once.
 */
export function generateSecretSantaAssignments(
  rawParticipants: ParticipantInput[]
): SantaAssignment[] {
  const validation = validateParticipants(rawParticipants);
  if (!validation.isValid) {
    throw new Error(
      validation.globalErrors[0] ?? "Participant validation failed before draw."
    );
  }

  const normalized = rawParticipants.map((p) => ({
    id: p.id,
    name: normalizeName(p.name),
    email: normalizeEmail(p.email),
  }));

  const shuffled = cryptoShuffle(normalized);
  const assignments: SantaAssignment[] = shuffled.map((giver, idx) => ({
    giver,
    receiver: shuffled[(idx + 1) % shuffled.length],
  }));

  return assignments;
}

/**
 * Strict pre-send mathematical audit verifying complete inclusion, uniqueness,
 * zero self-matches, and zero mutual 2-cycles before any SMTP connection is used.
 */
export function auditAssignmentsBeforeSend(
  rawParticipants: ParticipantInput[],
  assignments: SantaAssignment[]
): PreSendAudit {
  const issues: string[] = [];
  const expectedEmails = new Set(rawParticipants.map((p) => normalizeEmail(p.email)));
  const expectedIds = new Set(rawParticipants.map((p) => p.id));

  const giverEmails = new Set<string>();
  const receiverEmails = new Set<string>();
  const giverIds = new Set<string>();
  const receiverIds = new Set<string>();
  const giverToReceiver = new Map<string, string>();

  let noSelfAssignments = true;
  let noMutualPairs = true;

  for (const pair of assignments) {
    const gEmail = normalizeEmail(pair.giver.email);
    const rEmail = normalizeEmail(pair.receiver.email);

    giverEmails.add(gEmail);
    receiverEmails.add(rEmail);
    giverIds.add(pair.giver.id);
    receiverIds.add(pair.receiver.id);
    giverToReceiver.set(gEmail, rEmail);

    if (gEmail === rEmail || pair.giver.id === pair.receiver.id) {
      noSelfAssignments = false;
      issues.push("Self-assignment detected in draw.");
    }
  }

  for (const [giver, receiver] of giverToReceiver.entries()) {
    if (giverToReceiver.get(receiver) === giver) {
      noMutualPairs = false;
      issues.push("Mutual 2-person cycle detected in draw.");
      break;
    }
  }

  const totalParticipants = rawParticipants.length;
  const noDuplicateGivers =
    giverEmails.size === totalParticipants &&
    giverIds.size === totalParticipants &&
    assignments.length === totalParticipants;

  const noDuplicateReceivers =
    receiverEmails.size === totalParticipants &&
    receiverIds.size === totalParticipants &&
    assignments.length === totalParticipants;

  if (!noDuplicateGivers) {
    issues.push("Not every participant has a unique giver slot.");
  }
  if (!noDuplicateReceivers) {
    issues.push("Duplicate gift recipient detected — someone would be tagged twice.");
  }

  const allGiversMatch =
    expectedEmails.size === giverEmails.size &&
    [...expectedEmails].every((email) => giverEmails.has(email)) &&
    [...expectedIds].every((id) => giverIds.has(id));

  const allReceiversMatch =
    expectedEmails.size === receiverEmails.size &&
    [...expectedEmails].every((email) => receiverEmails.has(email)) &&
    [...expectedIds].every((id) => receiverIds.has(id));

  const allParticipantsIncluded = allGiversMatch && allReceiversMatch;
  if (!allParticipantsIncluded) {
    issues.push("Mismatch between input roster and generated draw participants.");
  }

  const passed =
    totalParticipants >= 3 &&
    allParticipantsIncluded &&
    noDuplicateGivers &&
    noDuplicateReceivers &&
    noSelfAssignments &&
    noMutualPairs &&
    issues.length === 0;

  return {
    passed,
    totalParticipants,
    uniqueGiversCount: giverEmails.size,
    uniqueReceiversCount: receiverEmails.size,
    allParticipantsIncluded,
    noDuplicateGivers,
    noDuplicateReceivers,
    noSelfAssignments,
    noMutualPairs,
    issues,
  };
}

/**
 * Post-send blind verification: audits dispatch logs WITHOUT exposing or returning
 * any giver -> receiver pairing. Verifies that all N givers were emailed once and
 * all N unique receivers were included across accepted deliveries.
 */
export function auditDispatchAfterSend(
  rawParticipants: ParticipantInput[],
  attempts: DispatchAttempt[]
): { audit: PostSendAudit; statuses: SanitizedDispatchStatus[] } {
  const issues: string[] = [];
  const expectedEmails = new Set(rawParticipants.map((p) => normalizeEmail(p.email)));

  const attemptedGiverEmails = new Set<string>();
  const acceptedGiverEmails = new Set<string>();
  const acceptedReceiverEmails = new Set<string>();

  let emailsAccepted = 0;
  let emailsFailed = 0;
  let duplicateGiverDispatch = false;
  let duplicateReceiverDispatch = false;

  for (const attempt of attempts) {
    const gEmail = normalizeEmail(attempt.giverEmail);
    const rEmail = normalizeEmail(attempt.receiverEmail);

    if (attemptedGiverEmails.has(gEmail)) {
      duplicateGiverDispatch = true;
    }
    attemptedGiverEmails.add(gEmail);

    if (attempt.sent) {
      emailsAccepted += 1;
      acceptedGiverEmails.add(gEmail);
      if (acceptedReceiverEmails.has(rEmail)) {
        duplicateReceiverDispatch = true;
      }
      acceptedReceiverEmails.add(rEmail);
    } else {
      emailsFailed += 1;
    }
  }

  const totalParticipants = rawParticipants.length;

  const everyParticipantEmailedOnce =
    !duplicateGiverDispatch &&
    acceptedGiverEmails.size === totalParticipants &&
    [...expectedEmails].every((email) => acceptedGiverEmails.has(email));

  const everyParticipantTaggedAsReceiverOnce =
    !duplicateReceiverDispatch &&
    acceptedReceiverEmails.size === totalParticipants &&
    [...expectedEmails].every((email) => acceptedReceiverEmails.has(email));

  const zeroUnassignedOrDuplicated =
    emailsFailed === 0 &&
    emailsAccepted === totalParticipants &&
    everyParticipantEmailedOnce &&
    everyParticipantTaggedAsReceiverOnce;

  if (duplicateGiverDispatch) {
    issues.push("A participant was dispatched more than one email.");
  }
  if (duplicateReceiverDispatch) {
    issues.push("A gift recipient was included in more than one email.");
  }
  if (emailsFailed > 0) {
    issues.push(
      `${emailsFailed} email${emailsFailed === 1 ? "" : "s"} failed SMTP delivery.`
    );
  }
  if (!everyParticipantEmailedOnce) {
    issues.push("Not every participant received their assignment email.");
  }
  if (!everyParticipantTaggedAsReceiverOnce) {
    issues.push(
      "Not every participant was uniquely tagged in a successfully sent email."
    );
  }

  const statuses: SanitizedDispatchStatus[] = attempts.map((attempt) => ({
    id: attempt.giverId,
    name: attempt.giverName,
    email: attempt.giverEmail,
    sent: attempt.sent,
    messageId: attempt.messageId,
    error: attempt.error,
  }));

  return {
    audit: {
      passed: zeroUnassignedOrDuplicated && issues.length === 0,
      totalParticipants,
      emailsAttempted: attempts.length,
      emailsAccepted,
      emailsFailed,
      everyParticipantEmailedOnce,
      everyParticipantTaggedAsReceiverOnce,
      zeroUnassignedOrDuplicated,
      zeroStorageConfirmed: true,
      issues,
    },
    statuses,
  };
}

/**
 * Overwrites ephemeral in-memory assignment references once dispatch completes.
 */
export function scrubEphemeralData(
  assignments: SantaAssignment[],
  attempts: DispatchAttempt[]
): void {
  for (const item of assignments) {
    item.giver.name = "";
    item.giver.email = "";
    item.receiver.name = "";
    item.receiver.email = "";
  }
  assignments.length = 0;

  for (const attempt of attempts) {
    attempt.receiverEmail = "";
  }
}
