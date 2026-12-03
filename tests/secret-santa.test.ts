import assert from "node:assert/strict";
import test from "node:test";
import { buildSecretSantaEmail } from "../lib/email-template";
import {
  auditAssignmentsBeforeSend,
  auditDispatchAfterSend,
  generateSecretSantaAssignments,
  scrubEphemeralData,
} from "../lib/secret-santa";
import {
  parseBulkParticipants,
  validateParticipants,
  type ParticipantInput,
} from "../lib/validation";

const sampleRoster: ParticipantInput[] = [
  { id: "1", name: "Clara Oswald", email: "clara@example.com" },
  { id: "2", name: "Arthur Pendelton", email: "arthur@example.com" },
  { id: "3", name: "Maya Lin", email: "maya@example.com" },
  { id: "4", name: "Liam Patel", email: "liam@example.com" },
  { id: "5", name: "Sofia Rossi", email: "sofia@example.com" },
];

test("validateParticipants rejects fewer than 3 participants", () => {
  const result = validateParticipants(sampleRoster.slice(0, 2));
  assert.equal(result.isValid, false);
  assert.equal(result.checks.minimumCountMet, false);
});

test("validateParticipants rejects duplicate emails regardless of case or whitespace", () => {
  const dupRoster: ParticipantInput[] = [
    { id: "1", name: "Alice", email: "alice@gmail.com" },
    { id: "2", name: "Bob", email: "  ALICE@GMAIL.COM " },
    { id: "3", name: "Charlie", email: "charlie@gmail.com" },
  ];
  const result = validateParticipants(dupRoster);
  assert.equal(result.isValid, false);
  assert.equal(result.checks.allEmailsUnique, false);
  assert.ok(result.rowErrors["1"]?.emailError);
  assert.ok(result.rowErrors["2"]?.emailError);
});

test("validateParticipants rejects duplicate names to keep gift tags unambiguous", () => {
  const dupNames: ParticipantInput[] = [
    { id: "1", name: "Alex", email: "alex1@gmail.com" },
    { id: "2", name: "  alex ", email: "alex2@gmail.com" },
    { id: "3", name: "Sam", email: "sam@gmail.com" },
  ];
  const result = validateParticipants(dupNames);
  assert.equal(result.isValid, false);
  assert.equal(result.checks.allNamesUnique, false);
});

test("parseBulkParticipants supports comma, angle bracket, and pipe formats", () => {
  const parsed = parseBulkParticipants(
    [
      "Clara Oswald, clara@gmail.com",
      "Arthur Pendelton <arthur@gmail.com>",
      "Maya Lin | maya@gmail.com",
    ].join("\n")
  );
  assert.equal(parsed.length, 3);
  assert.deepEqual(parsed[0], { name: "Clara Oswald", email: "clara@gmail.com" });
  assert.deepEqual(parsed[1], { name: "Arthur Pendelton", email: "arthur@gmail.com" });
  assert.deepEqual(parsed[2], { name: "Maya Lin", email: "maya@gmail.com" });
});

test("generateSecretSantaAssignments produces a valid single-cycle derangement across 200 runs", () => {
  for (let run = 0; run < 200; run++) {
    const assignments = generateSecretSantaAssignments(sampleRoster);
    const audit = auditAssignmentsBeforeSend(sampleRoster, assignments);
    assert.equal(audit.passed, true);
    assert.equal(audit.totalParticipants, sampleRoster.length);
    assert.equal(audit.uniqueGiversCount, sampleRoster.length);
    assert.equal(audit.uniqueReceiversCount, sampleRoster.length);
    assert.equal(audit.noSelfAssignments, true);
    assert.equal(audit.noMutualPairs, true);
  }
});

test("auditAssignmentsBeforeSend rejects tampered duplicate receiver or missing participant", () => {
  const assignments = generateSecretSantaAssignments(sampleRoster);
  // Corrupt: tag the first receiver twice, omitting another
  assignments[1] = {
    giver: assignments[1].giver,
    receiver: assignments[0].receiver,
  };
  const audit = auditAssignmentsBeforeSend(sampleRoster, assignments);
  assert.equal(audit.passed, false);
  assert.equal(audit.noDuplicateReceivers, false);
  assert.equal(audit.allParticipantsIncluded, false);
});

test("auditDispatchAfterSend verifies completeness without leaking receiver identities", () => {
  const assignments = generateSecretSantaAssignments(sampleRoster);
  const attempts = assignments.map((pair, idx) => ({
    giverId: pair.giver.id,
    giverName: pair.giver.name,
    giverEmail: pair.giver.email,
    receiverEmail: pair.receiver.email,
    sent: true,
    messageId: `<msg-${idx}@smtp.gmail.com>`,
  }));

  const { audit, statuses } = auditDispatchAfterSend(sampleRoster, attempts);
  assert.equal(audit.passed, true);
  assert.equal(audit.emailsAccepted, sampleRoster.length);
  assert.equal(audit.everyParticipantEmailedOnce, true);
  assert.equal(audit.everyParticipantTaggedAsReceiverOnce, true);
  assert.equal(audit.zeroStorageConfirmed, true);

  for (const status of statuses) {
    assert.equal("receiverEmail" in status, false);
    assert.equal("receiver" in status, false);
  }

  scrubEphemeralData(assignments, attempts);
  assert.equal(assignments.length, 0);
  assert.ok(attempts.every((item) => item.receiverEmail === ""));
});

test("auditDispatchAfterSend fails if any email fails delivery", () => {
  const assignments = generateSecretSantaAssignments(sampleRoster);
  const attempts = assignments.map((pair, idx) => ({
    giverId: pair.giver.id,
    giverName: pair.giver.name,
    giverEmail: pair.giver.email,
    receiverEmail: pair.receiver.email,
    sent: idx !== 2,
    error: idx === 2 ? "SMTP error" : undefined,
  }));

  const { audit } = auditDispatchAfterSend(sampleRoster, attempts);
  assert.equal(audit.passed, false);
  assert.equal(audit.emailsFailed, 1);
  assert.equal(audit.zeroUnassignedOrDuplicated, false);
});

test("buildSecretSantaEmail escapes HTML and includes only the giver and assigned receiver", () => {
  const mail = buildSecretSantaEmail({
    giverName: "Clara <Admin>",
    receiverName: "Arthur & Co",
    eventTitle: "North Pole Exchange",
    budgetNote: "$25",
    personalNote: "Bring cookies!",
  });

  assert.ok(mail.html.includes("Arthur &amp; Co"));
  assert.ok(mail.html.includes("Clara &lt;Admin&gt;"));
  assert.ok(mail.text.includes("Arthur & Co"));
  assert.equal(mail.html.includes("<Admin>"), false);
});
