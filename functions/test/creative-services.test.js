"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  validateCommissionRequest,
  validatePhotographyBooking,
} = require("../request-validation");

test("commission requests retain only valid customer fields", () => {
  assert.deepEqual(
    validateCommissionRequest({
      serviceId: "digital-portraits",
      name: "  Ana  ",
      email: " ANA@example.com ",
      phone: " 09123456789 ",
      commissionCategory: "Headshot",
      artStyle: "Soft color",
      description: "A personal portrait",
      referenceUrls: ["https://example.com/reference.png"],
      deadline: "2027-01-30",
      budget: "Request a Quote",
      usage: "Personal",
      instructions: "Please use warm colors.",
      acceptedTerms: true,
      ignored: "not retained",
    }),
    {
      serviceId: "digital-portraits",
      name: "Ana",
      email: "ana@example.com",
      phone: "09123456789",
      commissionCategory: "Headshot",
      artStyle: "Soft color",
      animationDurationSeconds: null,
      characterQuantity: null,
      backgroundComplexity: "Not applicable",
      description: "A personal portrait",
      referenceUrls: ["https://example.com/reference.png"],
      deadline: "2027-01-30",
      budget: "Request a Quote",
      usage: "Personal",
      instructions: "Please use warm colors.",
      acceptedTerms: true,
    },
  );
});

test("commission requests reject unaccepted terms, invalid links, and dates", () => {
  const request = {
    serviceId: "digital-portraits",
    name: "Ana",
    email: "ana@example.com",
    phone: "09123456789",
    commissionCategory: "Headshot",
    artStyle: "Soft color",
    description: "A personal portrait",
    usage: "Personal",
    acceptedTerms: true,
  };
  assert.equal(validateCommissionRequest({ ...request, acceptedTerms: false }), null);
  assert.equal(
    validateCommissionRequest({ ...request, referenceUrls: ["javascript:alert(1)"] }),
    null,
  );
  assert.equal(validateCommissionRequest({ ...request, deadline: "2027-02-31" }), null);
  assert.equal(validateCommissionRequest({ ...request, serviceId: "../private" }), null);
});

test("commission requests validate animation-specific inputs when provided", () => {
  const request = {
    serviceId: "character-animation",
    name: "Ana",
    email: "ana@example.com",
    phone: "09123456789",
    commissionCategory: "Character loop",
    artStyle: "Soft color",
    description: "A short loop",
    usage: "Personal",
    acceptedTerms: true,
    animationDurationSeconds: "12",
    characterQuantity: "2",
    backgroundComplexity: "Moderate",
  };
  const result = validateCommissionRequest(request);
  assert.equal(result.animationDurationSeconds, 12);
  assert.equal(result.characterQuantity, 2);
  assert.equal(result.backgroundComplexity, "Moderate");
  assert.equal(
    validateCommissionRequest({ ...request, animationDurationSeconds: "901" }),
    null,
  );
});

test("photography requests validate date, time, and participant count", () => {
  const request = {
    serviceId: "portrait-photography",
    name: "Ana",
    email: "ana@example.com",
    phone: "09123456789",
    date: "2027-01-30",
    time: "14:30",
    location: "Studio",
    participants: 2,
    budget: "Request a Quote",
    specialRequests: "",
  };
  assert.equal(validatePhotographyBooking(request).participants, 2);
  assert.equal(validatePhotographyBooking({ ...request, time: "25:00" }), null);
  assert.equal(validatePhotographyBooking({ ...request, participants: 31 }), null);
  assert.equal(validatePhotographyBooking({ ...request, date: "2027-02-31" }), null);
});
