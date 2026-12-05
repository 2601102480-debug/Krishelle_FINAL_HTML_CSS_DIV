"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  validateAccessRequest,
  validateContactRequest,
} = require("../request-validation");

test("valid contact requests are trimmed", () => {
  assert.deepEqual(
    validateContactRequest({
      name: "  Krishelle  ",
      email: " krishelle@example.com ",
      subject: "Art commission",
      message: "  Please contact me.  ",
    }),
    {
      name: "Krishelle",
      email: "krishelle@example.com",
      subject: "Art commission",
      message: "Please contact me.",
    },
  );
});

test("contact requests reject invalid email, subject, and oversized text", () => {
  assert.equal(
    validateContactRequest({
      name: "Visitor",
      email: "not-an-email",
      subject: "Other",
      message: "Hello",
    }),
    null,
  );
  assert.equal(
    validateContactRequest({
      name: "Visitor",
      email: "visitor@example.com",
      subject: "Unexpected",
      message: "Hello",
    }),
    null,
  );
  assert.equal(
    validateContactRequest({
      name: "Visitor",
      email: "visitor@example.com",
      subject: "Other",
      message: "x".repeat(5_001),
    }),
    null,
  );
});

test("valid access requests preserve only validated fields", () => {
  assert.deepEqual(
    validateAccessRequest({
      name: "  Team applicant ",
      email: " applicant@example.com ",
      phone: " 09123456789 ",
      reason: "Collaboration",
      message: "  I would like to help. ",
      extra: "discarded",
    }),
    {
      name: "Team applicant",
      email: "applicant@example.com",
      phone: "09123456789",
      reason: "Collaboration",
      message: "I would like to help.",
    },
  );
});

test("access requests reject missing phone and unsupported reasons", () => {
  const request = {
    name: "Applicant",
    email: "applicant@example.com",
    phone: "09123456789",
    reason: "Support",
    message: "Please consider my request.",
  };
  assert.equal(validateAccessRequest({ ...request, phone: "" }), null);
  assert.equal(validateAccessRequest({ ...request, reason: "Admin" }), null);
});
