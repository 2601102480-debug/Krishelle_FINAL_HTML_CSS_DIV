"use strict";

(() => {
  const config = window.PORTFOLIO_FIREBASE_CONFIG;

  if (!config || !window.firebase) {
    throw new Error(
      "Firebase client configuration is unavailable."
    );
  }

  // INITIALIZE FIREBASE
  const app = firebase.apps.length
    ? firebase.app()
    : firebase.initializeApp(config);

  // AUTHORIZED WEBSITE DOMAINS
  const hostedDomains = [
    "2601102480-debug.github.io",
    "krishelle-final-html-css-div.web.app",
    "krishelle-final-html-css-div.firebaseapp.com",
  ];

  let appCheck = null;
  let appCheckReady = Promise.resolve();

  // LOCAL DEVELOPMENT
  const isLocal = ["localhost", "127.0.0.1"].includes(
    location.hostname
  );

  // FIREBASE APP CHECK
  if (hostedDomains.includes(location.hostname) || isLocal) {

    if (
      !window.PORTFOLIO_APP_CHECK_SITE_KEY ||
      !firebase.appCheck
    ) {
      throw new Error(
        "Firebase App Check is not configured for this site."
      );
    }

    // DEBUG MODE FOR LOCAL DEVELOPMENT ONLY
    if (isLocal) {
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }

    appCheck = firebase.appCheck(app);

    appCheckReady = Promise.resolve(
      appCheck.activate(
        new firebase.appCheck.ReCaptchaEnterpriseProvider(
          window.PORTFOLIO_APP_CHECK_SITE_KEY
        ),
        true
      )
    );
  }

  // FIREBASE SERVICES
  const services = {
    app,

    // AUTHENTICATION
    auth: firebase.auth
      ? firebase.auth(app)
      : null,

    // FIRESTORE DATABASE
    db: firebase.firestore
      ? firebase.firestore(app)
      : null,

    // CLOUD FUNCTIONS
    functions: firebase.functions
      ? firebase.functions(app, "us-central1")
      : null,

    // APP CHECK TOKEN
    async getAppCheckToken() {
      await appCheckReady;

      if (!appCheck) {
        throw new Error(
          "App Check is unavailable on this domain."
        );
      }

      const result = await appCheck.getToken(false);

      if (!result.token) {
        throw new Error(
          "Firebase App Check did not return a token."
        );
      }

      return result.token;
    },
  };

  window.portfolioFirebase = Object.freeze(services);
})();
