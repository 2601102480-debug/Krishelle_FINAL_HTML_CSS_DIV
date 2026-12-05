"use strict";

const CONTACT_SUBJECTS = new Set([
  "Collaboration",
  "Support",
  "Art commission",
  "Other",
]);
const ACCESS_REASONS = new Set(["Collaboration", "Support", "Other"]);
const AVAILABILITY = new Set([
  "Commissions Open",
  "Limited Slots",
  "Fully Booked",
  "Temporarily Closed",
  "Coming Soon",
]);
const COMMISSION_STATUSES = new Set([
  "Request Submitted",
  "Under Review",
  "Quotation Sent",
  "Awaiting Customer Approval",
  "Awaiting Deposit",
  "In Progress",
  "Preview Available",
  "Revision Requested",
  "Awaiting Final Payment",
  "Completed",
  "Delivered",
  "Cancelled",
]);
const BOOKING_STATUSES = new Set([
  "Request Submitted",
  "Under Review",
  "Booking Approved",
  "Rejected",
  "Cancelled",
]);

function asPlainText(value, maxLength, optional = false) {
  if (optional && (value === undefined || value === null || value === "")) {
    return "";
  }
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text && text.length <= maxLength ? text : null;
}

function optionalInteger(value, maxValue) {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= maxValue
    ? parsed
    : undefined;
}

function requiredText(value, maxLength) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text && text.length <= maxLength ? text : null;
}

function validEmail(value) {
  return (
    typeof value === "string" &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}

function validateContactRequest(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;

  const name = requiredText(data.name, 100);
  const email = requiredText(data.email, 254);
  const subject = requiredText(data.subject, 80);
  const message = requiredText(data.message, 5_000);
  if (
    !name ||
    !email ||
    !validEmail(email) ||
    !CONTACT_SUBJECTS.has(subject) ||
    !message
  ) {
    return null;
  }

  return { name, email, subject, message };
}

function validateAccessRequest(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;

  const name = requiredText(data.name, 100);
  const email = requiredText(data.email, 254);
  const phone = requiredText(data.phone, 30);
  const reason = requiredText(data.reason, 40);
  const message = requiredText(data.message, 3_000);
  if (
    !name ||
    !email ||
    !validEmail(email) ||
    !phone ||
    !ACCESS_REASONS.has(reason) ||
    !message
  ) {
    return null;
  }

  return { name, email, phone, reason, message };
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateCommissionRequest(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;

  const name = asPlainText(data.name, 100);
  const email = asPlainText(data.email, 254);
  const phone = asPlainText(data.phone, 30);
  const serviceId = asPlainText(data.serviceId, 64);
  const commissionCategory = asPlainText(data.commissionCategory, 80);
  const artStyle = asPlainText(data.artStyle, 120);
  const animationDurationSeconds = optionalInteger(data.animationDurationSeconds, 900);
  const characterQuantity = optionalInteger(data.characterQuantity, 50);
  const backgroundComplexity = data.backgroundComplexity || "Not applicable";
  const description = asPlainText(data.description, 5_000);
  const deadline = asPlainText(data.deadline, 10, true);
  const budget = asPlainText(data.budget, 80, true);
  const usage = data.usage;
  const acceptedTerms = data.acceptedTerms;
  const instructions = asPlainText(data.instructions, 3_000, true);
  const referenceUrls = data.referenceUrls === undefined ? [] : data.referenceUrls;

  if (
    !name ||
    !email ||
    !validEmail(email) ||
    !phone ||
    !serviceId ||
    !/^[a-z0-9][a-z0-9-]{1,63}$/.test(serviceId) ||
    !commissionCategory ||
    !artStyle ||
    !description ||
    animationDurationSeconds === undefined ||
    characterQuantity === undefined ||
    !["Not applicable", "Simple", "Moderate", "Detailed"].includes(backgroundComplexity) ||
    (usage !== "Personal" && usage !== "Commercial") ||
    acceptedTerms !== true ||
    deadline === null ||
    budget === null ||
    instructions === null ||
    !Array.isArray(referenceUrls) ||
    referenceUrls.length > 5
  ) {
    return null;
  }

  if (deadline && !isValidDate(deadline)) return null;
  if (
    referenceUrls.some((value) => {
      if (typeof value !== "string" || value.length > 2_000) return true;
      try {
        return new URL(value).protocol !== "https:";
      } catch {
        return true;
      }
    })
  ) {
    return null;
  }

  return {
    name,
    email: email.toLowerCase(),
    phone,
    serviceId,
    commissionCategory,
    artStyle,
    animationDurationSeconds,
    characterQuantity,
    backgroundComplexity,
    description,
    deadline,
    budget,
    usage,
    acceptedTerms,
    instructions,
    referenceUrls,
  };
}

function validatePhotographyBooking(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;

  const name = asPlainText(data.name, 100);
  const email = asPlainText(data.email, 254);
  const phone = asPlainText(data.phone, 30);
  const serviceId = asPlainText(data.serviceId, 64);
  const date = asPlainText(data.date, 10);
  const time = asPlainText(data.time, 5);
  const location = asPlainText(data.location, 300);
  const specialRequests = asPlainText(data.specialRequests, 3_000, true);
  const budget = asPlainText(data.budget, 80, true);
  const participants = Number(data.participants);

  if (
    !name ||
    !email ||
    !validEmail(email) ||
    !phone ||
    !serviceId ||
    !/^[a-z0-9][a-z0-9-]{1,63}$/.test(serviceId) ||
    !isValidDate(date) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time || "") ||
    !location ||
    specialRequests === null ||
    budget === null ||
    !Number.isInteger(participants) ||
    participants < 1 ||
    participants > 30
  ) {
    return null;
  }

  return {
    name,
    email: email.toLowerCase(),
    phone,
    serviceId,
    date,
    time,
    location,
    participants,
    budget,
    specialRequests,
  };
}

module.exports = {
  requiredText,
  validEmail,
  validateContactRequest,
  validateAccessRequest,
  asPlainText,
  AVAILABILITY,
  COMMISSION_STATUSES,
  BOOKING_STATUSES,
  validateCommissionRequest,
  validatePhotographyBooking,
};
