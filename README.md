# CountCore TakeOff

Staff start a project here, send the drawings and the client documents, and get the takeoff back: the BOQ, the completed drawings with every device circled and numbered, and the takeoff notes. They read the BOQ and page through the drawings on the site, or download everything as one zip. They can also share chosen parts of a project with a freelancer or a partner company.

The site is plain HTML, CSS and JavaScript with no build step. Serve the folder from any static host. It is built to be published on GitHub Pages.

## Pages

For anyone:

- the home page, which says what comes back, how a project runs, that the counts are a working draft with no guarantee, and how accuracy will be recorded;
- How to use it, the step-by-step guide;
- Terms and rules;
- Files shared with you, where people outside the company sign in with a code sent to their email.

For staff, after Google sign-in with a company account and the details form:

- Projects, with search and filters;
- New project in four steps: people (collaborators at the company and people outside it), the project (name, client, a date filled with today), files (drawings and documents such as the RFP), and scope (systems, client specs and preferred products);
- the project page: status, questions, versions with View and Download all, issues, confirm receipt, collaborators, sharing, who opened the files and the activity;
- the viewer for each version, with tabs for the BOQ, the completed drawings and the files;
- Records, and for reviewers the accuracy table;
- Products, the company list offered when a project starts, with add, change, delete and bulk import from Excel, CSV or pasted cells;
- To check, for reviewers;
- Your details, with email preferences and "Sign out everywhere".

Every date a person can enter is filled with today and may be changed. The site always keeps the real time beside it, and both show on the project page.

## Languages, themes and screens

Every page works in English and Arabic, light and dark, and at phone, tablet and desktop widths. All text is in `i18n.js`; the Arabic still needs a native reader's check. On a first visit the site follows the browser language and the system theme, then keeps the visitor's choice. `theme.js` sets both before the page paints.

The font is Archivo, served from `fonts/` with its licence.

## Demo mode

While `googleClientId` or `backendUrl` in `config.js` is empty, the site runs as a demo. The example projects and products are made up and live only in the visitor's browser, and nothing is uploaded. The outside-person sign-in works in the demo with partner@example.com and the code 123456.

## Settings

`config.js` holds everything that changes per company: the company name and logo, the allowed email domain, the Google client ID, the backend address, the deletion days, how long sign-in and shares last, the date of the current terms, the departments, the systems, the spec defaults, the product slots per system and the accepted file types. Several of these must match `SETTINGS` in the backend.

When the terms change, edit them in `i18n.js` and set `termsVersion` to the new date. Everyone accepts them again at their next sign-in.

## The backend

The site posts JSON as `text/plain` to `backendUrl`: `{action, session, ...}`. Replies are `{ok: true, data}` or `{ok: false, key, params}`, where `key` names a message in `i18n.js`.

- Sign-in: `signIn` takes a Google ID token and returns a session signed by the backend. `codeStart` and `codeVerify` do the same for people outside the company with a 6-digit emailed code.
- Staff: `me`, `saveProfile`, `signOutAll`, `listJobs`, `getJob`, `listRecords`, `accuracy`, `jobAccess`, `createJob`, `startUpload`, `submitJob`, `answerQuestions`, `reportIssue`, `submitIssue`, `confirmReceipt`, `releaseVersion`, `sendBack`, `setKeepForTesting`, `setTeam`, `createShare`, `revokeShare`, `viewVersion`, `readFile`, `listProducts`, `saveProduct`, `deleteProducts`, `importProducts`.
- Outside people: `me`, `signOutAll`, `listShared`, `viewVersion` and `readFile`, each limited to their own shares.

Uploads go straight to Drive in 8 MB pieces through a resumable upload address from `startUpload`. Downloads come back through `readFile` in 8 MB pieces, and every piece is checked again. No file is ever shared by link.

The backend and the worker live in a separate private repository with their setup guide.

## Security on a static host

GitHub Pages cannot send security headers, so `index.html` carries a strict content policy as a meta tag and `theme.js` hides the page and breaks out if it is ever loaded inside another site's frame. The session is kept in the tab, or on the device for 30 days when "keep me signed in" is ticked.

No drawings, client names, project data, keys or prices belong in this repository.
