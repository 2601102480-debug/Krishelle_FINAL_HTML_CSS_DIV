
"use strict";

/* =========================================
   AUTHORIZED OWNER ACCOUNT
========================================= */

const OWNER_EMAIL = "gayumanekrishelle@gmail.com";
const OWNER_UID = "fdAZPJ35RZWcasMcfTzdbfSMYiO2";

/* =========================================
   AUTHORIZED CREATIVE PARTNER ACCOUNT
========================================= */

const PARTNER_EMAIL = "pm.rosalejos23@gmail.com";
const PARTNER_UID = "ciz1J9RjIOP0TiJSD1Ad4vDAuGu2";

/* =========================================
   VERIFIED ACCOUNT CHECK
========================================= */

function isVerifiedAccount(authContext, uid, email) {
  const token = authContext && authContext.token;

  return Boolean(
    token &&
      authContext.uid === uid &&
      token.email_verified === true &&
      typeof token.email === "string" &&
      token.email.toLowerCase() === email
  );
}

/* =========================================
   OWNER EMAIL AND UID VERIFICATION
========================================= */

function isVerifiedOwnerEmail(authContext) {
  return isVerifiedAccount(
    authContext,
    OWNER_UID,
    OWNER_EMAIL
  );
}

/* =========================================
   OWNER ADMINISTRATOR AUTHORIZATION
========================================= */

function isVerifiedOwner(authContext) {
  return (
    isVerifiedOwnerEmail(authContext) &&
    authContext.token.owner === true
  );
}

/* =========================================
   CREATIVE PARTNER VERIFICATION
========================================= */

function isVerifiedPartnerEmail(authContext) {
  return isVerifiedAccount(
    authContext,
    PARTNER_UID,
    PARTNER_EMAIL
  );
}

/* =========================================
   AUTHORIZED STAFF ACCESS
========================================= */

function isVerifiedStaff(authContext) {
  return (
    isVerifiedPartnerEmail(authContext) &&
    authContext.token.staff === true
  );
}

/* =========================================
   AUTHORIZED TEAM ACCESS
========================================= */

function isVerifiedTeam(authContext) {
  return (
    isVerifiedOwner(authContext) ||
    isVerifiedStaff(authContext)
  );
}

/* =========================================
   EXPORT AUTHORIZATION FUNCTIONS
========================================= */

module.exports = {
  OWNER_EMAIL,
  OWNER_UID,
  PARTNER_EMAIL,
  PARTNER_UID,
  isVerifiedAccount,
  isVerifiedOwner,
  isVerifiedOwnerEmail,
  isVerifiedPartnerEmail,
  isVerifiedStaff,
  isVerifiedTeam,
};
