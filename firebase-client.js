"use strict";

(() => {
  const config = window.PORTFOLIO_FIREBASE_CONFIG;
  if (!config || !window.firebase) {
    throw new Error("Firebase client configuration is unavailable.");
  }

  const app = firebase.apps.length
    ? firebase.app()
    : firebase.initializeApp(config);
  const hostedDomain = "loxy-portfolio.web.app";
  let appCheck = null;
  let appCheckReady = Promise.resolve();

  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);

if (location.hostname === hostedDomain || isLocal) {
  if (!window.PORTFOLIO_APP_CHECK_SITE_KEY || !firebase.appCheck) {
    throw new Error("Firebase App Check is not configured for this site.");
  }

  if (isLocal) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true; // must be set before activate()
  }

  appCheck = firebase.appCheck(app);
  appCheckReady = Promise.resolve(
    appCheck.activate(
      new firebase.appCheck.ReCaptchaEnterpriseProvider(
        window.PORTFOLIO_APP_CHECK_SITE_KEY,
      ),
      true,
    ),
  );

  }

  const services = {
    app,
    auth: firebase.auth ? firebase.auth(app) : null,
    db: firebase.firestore ? firebase.firestore(app) : null,
    functions: firebase.functions
      ? firebase.functions(app, "us-central1")
      : null,
    async getAppCheckToken() {
      await appCheckReady;
      if (!appCheck) {
        throw new Error("App Check tokens are available on the hosted site only.");
      }

      const result = await appCheck.getToken(false);
      if (!result.token) {
        throw new Error("Firebase App Check did not return a token.");
      }
      return result.token;
    },
  };

  window.portfolioFirebase = Object.freeze(services);
})();
