"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  OWNER_UID,
  PARTNER_UID,
  PARTNER_EMAIL,
  isVerifiedOwner,
  isVerifiedOwnerEmail,
  isVerifiedStaff,
} = require("../auth-authorization");

const verifiedOwner = {
  uid: OWNER_UID,
  token: {
    email: "GayumaneKrishelle@gmail.com",
    email_verified: true,
    owner: true,
  },
};

test("owner bootstrap is limited to the verified owner email", () => {
  assert.equal(isVerifiedOwnerEmail(verifiedOwner), true);
  assert.equal(
    isVerifiedOwnerEmail({
      uid: "different-uid",
      token: { email: "other@example.com", email_verified: true },
    }),
    false,
  );
  assert.equal(
    isVerifiedOwnerEmail({
      uid: "different-uid",
      token: {
        email: "gayumanekrishelle@gmail.com",
        email_verified: true,
        owner: true,
      },
    }),
    false,
  );
  assert.equal(
    isVerifiedOwnerEmail({
      token: { email: "gayumanekrishelle@gmail.com", email_verified: false },
    }),
    false,
  );
});

test("owner authorization requires the server-assigned owner claim", () => {
  assert.equal(isVerifiedOwner(verifiedOwner), true);
  assert.equal(
    isVerifiedOwner({
      uid: OWNER_UID,
      token: { email: "gayumanekrishelle@gmail.com", email_verified: true },
    }),
    false,
  );
});

test("staff authorization requires a verified account and staff claim", () => {
  assert.equal(
    isVerifiedStaff({
      uid: PARTNER_UID,
      token: {
        email: PARTNER_EMAIL,
        email_verified: true,
        staff: true,
      },
    }),
    true,
  );
  assert.equal(
    isVerifiedStaff({
      uid: PARTNER_UID,
      token: {
        email: PARTNER_EMAIL,
        email_verified: false,
        staff: true,
      },
    }),
    false,
  );
  assert.equal(
    isVerifiedStaff({
      uid: "different-uid",
      token: {
        email: PARTNER_EMAIL,
        email_verified: true,
        staff: true,
      },
    }),
    false,
  );
});
