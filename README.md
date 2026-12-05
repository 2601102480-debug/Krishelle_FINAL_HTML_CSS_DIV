# KRISHELLE'S FOX & INK PORTFOLIO — HTML / CSS / DIV

## WHAT THIS PACKAGE IS
A separated-page portfolio (HTML, CSS, JavaScript) with Firebase Authentication, Firestore, and optional Cloud Functions. The selected Firebase project is `krishelle-final-html-css-div`. The dashboard is restricted to the configured owner and partner accounts. Firebase Cloud Functions are not required for the email/password-only login path.

## FIRST: HOW TO OPEN IT IN VS CODE
1. Download `Krishelle_FINAL_HTML_CSS_DIV.zip`.
2. Right-click the ZIP > **Extract All**. Keep the files in one folder.
3. Open **Visual Studio Code** > File > Open Folder > select `Krishelle_FINAL_HTML_CSS_DIV`.
4. Install **Live Server** (Ritwick Dey) under Extensions if needed.
5. Right-click `index.html` > **Open with Live Server**.
6. Your browser opens at a local address like `http://127.0.0.1:5500/index.html`.
7. `dashboard.html` is protected by Firebase Authentication and Firestore rules; access still requires the deployed Firebase backend.

## PAGE FLOW — SEPARATE HTML FILES
- `index.html` — FIRST PAGE: entrance, large PORTFOLIO heading, clouds, live clock/date, opening box, guest and staff buttons.
- `welcome.html` — SECOND PAGE 2.1: fading WELCOME, falling leaves and layered forest, scroll-down arrow.
- `home.html` — THIRD PAGE 2.2: introduction, fox theme, project shortcut, navigation, theme and language buttons.
- `projects.html` — PAGE 2.3: swipe-by-arrow project carousel: Little Garden, PawtrolHope concept, Fox & Ink.
- `about.html` — education, resume, skills, progress bars, hobbies and coworker profile.
- `gallery.html` — category filters and artwork.
- `contacts.html` — social links, Discord username copy, GCash number copy, Instagram QR and email inquiry.
- `garden.html` — full-screen canvas garden game with plant selection, day/night, water, optional synthesized sounds, and a Services icon.
- `thankyou.html` — thank-you screen and game link.
- `services.html` — creative services catalog, live Firestore availability, and commission/photography request forms.
- `login.html` — Firebase email/password staff sign-in and secure access-request form.
- `dashboard.html` — authenticated staff dashboard for Firestore inquiries/access requests; the gallery editor remains browser-local.

## WHAT THE SHARED FILES DO
- `style.css` — palette, spacing, typography, layouts, floating clouds, forest, falling leaves, keyframes, responsive design.
- `pages.js` — clock, opening box, theme toggle, slides, gallery filters and garden controls.
- `firebase-config.js` / `firebase-client.js` — public Firebase web configuration and App Check initialization. Firebase web API/site keys are public identifiers, not private server credentials.
- `firebase-workflows.js` — verified email/password sign-in, account allowlisting, request forms, and dashboard loading.
- `firestore.rules` — restricts private request data to the verified owner and partner accounts; published service details are read-only to visitors.
- `services.js` / `services-admin.js` — service catalog and team management interfaces.
- `garden-game.css` / `garden-game.js` — page-scoped canvas game styling and interactions.
- `functions/` — contact, commission, booking, and service-management endpoints. Cloud Functions deployment requires a billing-enabled Firebase project.
- `assets/` — image assets and Instagram QR.
- `design-references/` — your original PDF and selected reference screenshots. These are DESIGN REFERENCES, not GIFs.

## STEP-BY-STEP TEST
1. Open `index.html`: watch clouds; confirm clock ticks.
2. Click the little box twice: note appears, then disappears.
3. Click **Get Started**: opens `welcome.html`.
4. Click the down arrow: opens `home.html`.
5. Open **Projects**: use left/right arrows.
6. Open **Gallery**: test filters.
7. Open **Contacts**: test Facebook, Instagram and email; Discord and GCash buttons copy text. The message form uses the deployed Firebase function; if unavailable, it offers an email draft instead.
8. Open **Game**: choose a plant, click soil, water, switch day/night, turn sound on, click meow. Sound may require a first user click.
9. Open **Staff Login** after both authorized accounts have been created and verified in Firebase Authentication. Sign in with the account email and password.
10. Only the configured owner and partner can access the dashboard. Its artwork editor still stores data only in the current browser.

## HOW TO ADD YOUR GIFS
1. Place real `.gif` files in `assets/`: `fox.gif`, `cat.gif`, `welcome.gif`.
2. To set your welcome animation, open `style.css` and find `To use your own welcome GIF`; remove the comment markers around the `.welcome` CSS rule.
3. To display fox animation, put `<img class="custom-fox" src="assets/fox.gif" alt="Animated fox">` inside the relevant `<div>` in `home.html`.
4. For gallery artwork, put the image in `assets/`, then add its relative path using the dashboard demo. This is browser-local only. To publish artwork to everyone, update the source HTML/JS or use cloud storage and a backend.
5. Do not use a screenshot renamed `.gif`: it will not animate.

## HOW TO EDIT COLORS AND FONTS
Open `style.css`, find `:root`, and change `--bg`, `--ink`, `--forest`, `--orange`, `--surface`.
Suggested colors: ivory `#f5eee2`, ink `#1a2923`, forest `#284b39`, fox orange `#d97739`.

## HOW TO CONNECT YOUR OTHER WEBSITE
Your PawtrolHope URL was not provided. Once you publish PawtrolHope, replace the PawtrolHope project destination in the `projects` array in `pages.js` with its real `https://` URL. Do not invent a link.

## CONTACT INFORMATION CURRENTLY IN THE FRONT END
- Email: gayumanekrishelle@gmail.com
- Facebook: https://www.facebook.com/share/1Sr5bTuViN/
- Instagram: https://www.instagram.com/my_ministract_animation712/
- Discord username: istingkols172 (copy only, not a verified direct link)
- GCash number: 09350973712 (copy only; **not** an automatic payment)

## IMPORTANT: BEFORE PUBLISHING
- Never put the admin or coworker passwords in HTML, CSS, JS, README, or GitHub. Change the credentials shared in chat before real deployment.
- Set up server-side authentication (e.g. Firebase Auth) and protected database rules; coworker access must be approved by admin server-side.
- Email verification requires an email service or authenticated backend; SMS requires an SMS provider. A `mailto:` link only prepares an email.
- Use a verified payment gateway for real transactions. Never mark a donation paid merely because a user entered an amount.
- Connect analytics for real views; a bar chart with static data is not real tracking.
- For chat, connect a service with user privacy protections. For Discord calls, provide a real invite URL after you create one.
- The dashboard is protected by Firebase Authentication checks and Firestore rules. Do not deploy the site without its matching Firebase client configuration.
- Only use original or appropriately licensed art/music. Add audio controls and respect reduced-motion preferences.

## TROUBLESHOOTING
- Blank image? Check file spelling, extension and `assets/` path.
- CSS missing? Keep `style.css` next to each HTML file.
- JS not running? Keep `pages.js` next to each HTML file; open browser DevTools > Console.
- Contact/access forms use callable functions when deployed; if a function is unavailable, the page reports the failure and offers an email draft where applicable.
- New art not showing on another device? `localStorage` is browser-specific.
- Sound muted? Click Sound On first; browsers require user interaction for audio.
- The theme persists on the same browser via localStorage.

## REFERENCE MAP TO YOUR PDF
- PDF pp. 1–3: fox art and radial shortcut idea (visual inspiration).
- PDF pp. 4–7: home, skill montage, contacts, next arrow.
- PDF pp. 8–13: education, skills, interests, languages, coworker.
- PDF pp. 14–17: gallery, GIF/video categories, thank-you/game.
- PDF pp. 18–24: admin, coworker, customer, login, registration, payment, dashboard (UI prototype only).

The included code implements the general design and interaction patterns; it is not a pixel-for-pixel Figma export. Features needing real server credentials or third-party accounts are clearly left as integration tasks rather than pretending to work.

## FIREBASE LOGIN AND SPARK DEPLOYMENT

The Firebase project is `krishelle-final-html-css-div`; its Hosting URL is `https://krishelle-final-html-css-div.web.app`. The source permits only these configured Firebase accounts to use the dashboard:

- Owner: `gayumanekrishelle@gmail.com` (UID `fdAZPJ35RZWcasMcfTzdbfSMYiO2`)
- Partner: `pm.rosalejos23@gmail.com` (UID `ciz1J9RjIOP0TiJSD1Ad4vDAuGu2`)

### Configure the real accounts

1. In Firebase Console, choose project `krishelle-final-html-css-div`, then open **Authentication → Sign-in method** and enable **Email/Password**.
2. Under **Authentication → Users**, confirm that each authorized account exists and has a verified email. If an account is missing, create it through the Firebase Console or the owner's account-creation flow, then complete email verification. Do not share passwords or place them in project files.
3. Confirm **Firestore Database** is active and the published rules match `firestore.rules`. Rules require the exact UID, matching email, and verified email; all other users are denied.
4. Sign in at `login.html` using the account's own email and password. A verified account outside the owner/partner allowlist is signed out and denied dashboard access.

### Deploy Hosting and Firestore rules (Spark-compatible)

From PowerShell in the project root, first confirm the selected project is correct:

```powershell
npm install -g firebase-tools
firebase login
firebase projects:list
firebase use krishelle-final-html-css-div
firebase deploy --only firestore:rules,hosting --project krishelle-final-html-css-div
```

The deploy command publishes only this portfolio's Hosting files and Firestore rules. No billing upgrade is needed for this Hosting/Firestore-only deployment. It does not deploy Cloud Functions, send email, create Firebase Auth users, or grant access to new accounts. The Functions package intentionally has no deployment script to avoid accidentally deploying paid services.

To run the Functions emulator without deploying, install the Functions dependencies and run this from the project root:

```powershell
npm --prefix functions install
npm --prefix functions run serve
```

### Services and Spark limitations

- Email/password sign-in, Firebase email verification, password reset, and account allowlisting are client-side Firebase Auth features and do not require Cloud Functions.
- The Services page displays availability and starting prices only from published Firestore service records. The owner or partner must configure and publish each record in the dashboard; no demo availability or invented prices are seeded.
- Commission and photography forms call Firebase Functions. The source validates requests, creates private tracking tokens for commissions, and checks photography time-slot conflicts on staff approval. These features remain offline until Functions are deployed.
- After Functions and rules are deployed, authorized staff can add/edit catalog entries in the dashboard. Use the service IDs shown in the form suggestions. Leave a price blank to show “Request a Quote”; do not publish availability until it is accurate.
- Secure image uploads are not active because Firebase Storage access and upload rules have not been configured. Customers can provide HTTPS reference links instead.
- Email notifications are not configured, so request receipts, quotations, and booking updates are not emailed. The commission tracking link is shown once after a successful submission; customers should save it.
- The `creativeRateLimits.expiresAt` field should be configured for Firestore TTL cleanup before public request Functions are deployed.
- The draft commission terms are explicitly marked as unapproved. The owner can edit and publish them from the dashboard.
- Cloud Functions and the Firebase Storage bucket may require Blaze billing. Do not upgrade or deploy paid services without the owner's explicit authorization. The dashboard login does not depend on Functions.
- The partner account already listed above is the only non-owner account allowed. Adding another account safely requires changing the allowlist and Firestore rules and redeploying them; do not share the owner's credentials.

### Current verification status

- Implemented in source: password-only sign-in, required Firebase email verification, owner/partner UID-and-email allowlist, and matching Firestore read restrictions.
- Implemented in source only: canvas Garden game, Services catalog, request validation, private commission tracking, booking approval slot locks, service-management controls, and editable draft terms.
- Not verified live from this workspace: Firebase account state, App Check site-key/domain configuration, deployed rules, and production sign-in. These require the project owner's Firebase Console and account authorization.
- Not deployed during this change. Hosting, rules, and Functions source do not yet include these updates on the live site.
- Pending configuration: link billing if the owner approves, deploy the added Functions and Firestore rules, configure secure Storage uploads, configure an email delivery provider, and resolve the current App Check errors before enabling live submissions.
- Not implemented: payment processing, recorded deposits, revenue summaries, customer notifications, and direct file attachments. No payments are taken and no email delivery is simulated.
