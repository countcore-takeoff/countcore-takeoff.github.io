# CountCore TakeOff

Staff start a project here, send the drawings and the client documents, and get the takeoff back: the BOQ, the completed drawings with every device circled and numbered, and the takeoff notes. They read the BOQ and page through the drawings on the site, or download everything as one zip. They can also share chosen parts of a project with a freelancer or a partner company.

The site is plain HTML, CSS and JavaScript with no build step. Serve the folder from any static host. It is built to be published on GitHub Pages.

## Pages

For anyone:

- the home page, which says what comes back, how a project runs (the five steps play in turn, each with a small drawing), which systems are covered, that the counts are a working draft with no guarantee, and how accuracy will be recorded;
- Sign in, the staff sign-in page (`#/signin`), reached from the Sign in button in the bar and on the home page. In demo mode those buttons open the demo account instead, and the page shows only to report a sign-in error. A link to a staff page opened while signed out, such as a project link in an email, shows this page under that link's address with a line over the form ("Sign in to open DC-0001." for a project, "Sign in to open that page." for the others), and the page itself opens once the person is signed in; the demo shows the home page there instead. It sits on the drafting grid beside the example sheet from the home page, as does Files shared with you;
- How to use it, the step-by-step guide;
- Terms and rules;
- Files shared with you, where people outside the company sign in with a code sent to their email, or with Google when the site has a Google client ID and the address the share went to is a Google account. Before the first view or download of each share they tick "I will keep these files confidential and use them only for this project".

For staff, after signing in with their company Microsoft account and filling in the details form:

- Projects, with search and filters;
- New project in four steps: people (collaborators at the company and people outside it), the project (name, client, a date filled with today), files (drawings and documents such as the RFP, whether the set includes the legend and whether there is an RFP or specification), and scope (systems, client specs and preferred products). With no legend, the page says the count goes ahead by symbol and the names come once the legend is sent. Someone who moves to another page while the files upload is left on that page, and a note in the corner says when the project is sent, with a link to it, or that it failed;
- the project page: status, the time the first version is expected by (an estimate from the files sent, refined once the takeoff PC has read the drawings, with what it rests on and whether counting has started), questions, versions with View and Download all, issues, confirm receipt, collaborators, sharing (with whether each outside person has agreed to the confidentiality note), who opened the files and the activity;
- the viewer for each version, with tabs for the BOQ, the completed drawings and the files. In the check view, Hide counted (key L) shows a page with every counted symbol faded and its circle and number taken off, so a symbol the count missed stands out. `leftover.js` does this in the browser from the version's mark places: it finds each circle and number on the page picture and says on the page how many counted symbols it could not find exactly. A version sent without mark places has no such button;
- Records, with search, and for reviewers the accuracy table;
- Products, the company list offered when a project starts, with add, change, delete and bulk import from Excel, CSV or pasted cells;
- To check, for reviewers;
- Your details, with the position (chosen from the company list and approved before it counts), email preferences and "Sign out everywhere";
- People, for approvers only: everyone who has signed in, with the position they asked for, the approved one, the status and the last sign-in. Approvers approve a request, set a different position, reject with a reason, and block or unblock. Nobody decides their own position.

## Positions

Each member of staff picks a position from `positions` in `config.js`, which must match `positions` in the backend. Management decides the list. Until an approver approves the position, the person works at level 1: their own projects and the ones they are added to. Your details says where the request stands, and the projects page says it once in a line at the top. A change keeps the approved position until the new one is approved.

Level 1 reaches its own projects and the ones it is added to. Level 2 (senior engineers and team leads) also reaches every project started by someone at level 1 in their approved department; someone with no approved position counts as level 1. Level 3 (the manager positions) also reaches every project started by anyone in their approved department, and level 4 (director and general manager) every project. Through a position the access is the same as the person who started the project, apart from the reviewer actions. The project page says when someone reaches it through their position, and each open or change shows in who opened the files. The backend setting `hierarchyAccess` turns this reach off.

Where staff pick collaborators, the address box suggests colleagues with their name and approved position, and the collaborator list on a project shows the same.

The company logo shows in the header and footer only while a member of staff is signed in with their own account, never in the demo. It follows the theme: the dark lettering on light pages and the white lettering on dark ones. The home page, the guide, the terms, the sign-in page for people outside the company and the pages those people use show the application's name alone, set as text.

Every date a person can enter is filled with today and may be changed. The site always keeps the real time beside it, and both show on the project page.

A share ends at the end of its last day in the company's time zone (`timeZone` in `config.js`, the same as the backend's), and its end date is printed in that zone, so every reader sees the day that was picked. The needed-by date is printed the same way wherever the reader is.

The share forms offer an end date `shareDefaultDays` (14) ahead and accept one up to `shareMaxDays` (30) ahead, the same limit as the backend's. A personal email address (the lists `WEBMAIL_DOMAINS` and `WEBMAIL_NAMES` in `api.js`, kept the same as the backend's) can be shared with only by a reviewer: the backend answers a reviewer with `e_webmail_confirm` and the page asks them to confirm the address, then sends the share again with `webmail: true`; anyone else gets `e_webmail`. One person makes at most 10 shares a day (the backend's `sharesPerPersonPerDay`; `SHARES_PER_DAY` in `api.js` for the demo): the next is refused with `e_too_many` and `params.what` `shares`, which the page shows as a message of its own, not the one about sign-in codes. End shows on a share only to the sender, the person who made it and reviewers, and Received, all good only to the sender and the collaborators, as the backend allows.

When the takeoff PC has not been in touch with the backend for a while (2 hours by default), every staff page shows one line under the header saying so, because new projects wait until it is back. The site asks the backend at most every 5 minutes.

## Errors in the browser

A script error or an unhandled promise rejection from the site's own files is sent to the backend's Errors tab, so it can be fixed. Only the kind, the page pattern (such as `/job/:id`, never the project number) and the first 300 characters of the message go. Email addresses and anything that looks like a token are taken out first. Nothing is sent before sign-in, each message goes once, and a page load sends at most ten. The backend limits each session again and scrubs the text a second time.

## Languages, themes and screens

Every page works in English and Arabic, light and dark, and at phone, tablet and desktop widths. Moving to another page puts the keyboard focus at the start of the new page's content, and a form that finds a problem marks the fields concerned and moves to the first of them. All text is in `i18n.js`; the Arabic still needs a native reader's check. On a first visit the site follows the browser language and opens in the dark theme, then keeps the visitor's choice. `theme.js` sets both before the page paints.

The font is Archivo, served from `fonts/` with its licence.

`motion.js` adds the small movements: blocks rising in as they reach the screen, the five steps playing in turn with the page held still (two seconds a step; on a wide screen the row plays in one hold of about ten seconds once it comes up the screen, on a narrow screen the page holds at each step as it arrives; the line runs from dot to dot with a small sheet at its end; Escape, Tab, any link or button, or the Show all steps button ends the hold, and it plays once a visit), the bar that shortens on scroll, the reading progress line, the back-to-top button and the example sheet leaning towards a mouse pointer. With the file missing, or with reduced motion set in the system, every page reads the same and nothing moves.

## Microsoft sign-in

Staff sign in with their company Microsoft account. The staff sign-in page (`#/signin`) shows "Sign in with Microsoft" the way Microsoft's button guidance draws it: the four-square logo and the words on white with a grey edge in the light theme, on dark grey in the dark theme, in English or Arabic. Sign in in the bar and on the home page goes to it.

The button sends the whole page to Microsoft's sign-in for the company tenant (`microsoftTenantId`) with the authorization code flow and PKCE (S256), the scopes `openid profile email` and `prompt=select_account`. The state, the nonce, the code verifier, the "keep me signed in" choice and the page to return to wait in `sessionStorage` for that tab. Microsoft sends the browser back to the site's address with a code. The site checks the state, takes the code out of the address bar and posts it with the verifier to the backend, which redeems it with the client secret, checks the ID token and returns its own session. The browser never holds a Microsoft token.

The address Microsoft sends people back to is the page's own address without `index.html`. It must be registered in the Entra app exactly as the site address, ending in a slash, for example `https://countcore-takeoff.github.io/`, and match `siteUrl` in the backend.

An error from Microsoft shows on the sign-in page in the site's language with the next step. When the IT team has to approve the app first, the message says so.

`microsoftLoginBase` is Microsoft's sign-in address. It is there for the local test server, which points it at its stand-in; leave it as it is on the live site.

## Google sign-in for people outside the company

Optional. With `googleClientId` set, Files shared with you also shows "Sign in with Google", which Google draws itself in the site's theme (filled black on light pages, the white outline version on dark ones, drawn again when the theme changes) and in the site's language. It takes any Google account and needs its own Google OAuth client, with the same client ID as `clientId` in the backend. A company account signed in this way still goes the staff route, and any other account the outside route, where the backend checks for an active share. With `googleClientId` empty the button is not shown and outside people sign in with the emailed code.

## Demo mode

While `backendUrl` in `config.js` is empty, the site runs as a demo. The example projects and products are made up and live only in the visitor's browser, and nothing is uploaded. The buttons in the bar and on the home page read "Demo access for" and the company name, and open the demo straight away as an example member of staff, without stopping at the sign-in page, and never contact Microsoft or Google. The demo user starts with their details filled in, so the projects open at once. Their details can still be changed on Your details. On Files shared with you a plain "Open the demo" button signs in as partner@example.com. The code sign-in works with partner@example.com and the code 123456. In the demo the takeoff PC is always in touch, and the estimate uses the backend's default figures and is never refined. The demo user is an approver, and example colleagues show each stage of a position: approved, waiting, a change waiting, none chosen yet and blocked. The demo user's own request stays waiting, since another approver would decide it.

## Settings

`config.js` holds everything that changes per company: the company name and logo, the allowed email domain, the tenant ID and application (client) ID of the Microsoft sign-in app, the optional Google client ID for people outside the company, the backend address, the deletion days, how long sign-in and shares last, the date of the current terms, the departments, the positions with their levels, the systems, the spec defaults, the product slots per system and the accepted file types. Several of these must match `SETTINGS` in the backend.

When the terms change, edit them in `i18n.js` and set `termsVersion` to the new date. Everyone accepts them again at their next sign-in.

## The backend

The site posts JSON as `text/plain` to `backendUrl`: `{action, session, ...}`. Replies are `{ok: true, data}` or `{ok: false, key, params}`, where `key` names a message in `i18n.js`.

- Sign-in: `signInMicrosoft` takes the code Microsoft sent back with `codeVerifier`, `redirectUri`, `nonce` and `remember`. The backend redeems the code, checks the ID token and returns a session signed by the backend, or refuses with a key such as `e_ms_code`, `e_ms_not_staff`, `e_ms_setup` or `e_refused`. `signIn` takes a Google ID token of a company account and returns the same kind of session. `guestGoogle` takes a Google ID token of any other account and returns a guest session when something is shared with its address, or refuses with `e_no_share`; given a company account it signs in as `signIn` does. `codeStart` and `codeVerify` give the same guest session with a 6-digit emailed code; `codeStart` sends a company address to Microsoft sign-in with `e_use_microsoft`, refuses with `e_too_many` past the code limits, and refuses with `e_mail_down` while the day's sending quota is used up. That last reply goes to every address alike, so it says nothing about any one of them, and the sign-in pages say codes cannot be emailed just now.
- Staff: `me` (with `approver` and `level`; `signIn` returns both too), `saveProfile` (with `position`, the id of a position from the list), `signOutAll`, `endSession` (sent by Sign out: it ends that one session on the backend; the page signs out without waiting for the answer, and the request is sent with keepalive so closing the tab straight after does not stop it), `listJobs` (each project with `eta`, the time estimate for its first version; a project reached through a position comes as its list line only: number, name, client, status, sender, dates, version numbers and `access: 'position'`), `getJob` (with `people`: the name and approved position of the starter and each collaborator; and `access`: `own`, or `position` when reached through a position), `listRecords`, `accuracy`, `jobAccess`, `createJob` (with `legend` and `rfp` in the project details, and `requestId`, made once per send: the same person's same id within 24 hours answers with the project the first try made), `startUpload`, `submitJob` (a project already sent answers as sent), `answerQuestions`, `reportIssue`, `submitIssue`, `confirmReceipt` (the sender or a collaborator only, else `e_not_team`), `releaseVersion`, `sendBack`, `setKeepForTesting`, `setTeam`, `createShare` (`expires` within `shareMaxDays`; `webmail: true` from a reviewer for a personal address), `revokeShare` (the sender, the person who made the share or a reviewer, else `e_share_end`), `viewVersion`, `readFile` (while a version waits for the manual check, the sender, the collaborators and staff with position access get it in `listJobs` and `getJob` with `unchecked: true`, and `viewVersion`, `readFile` and `getMarks` open it for them with `unchecked: true` in `viewVersion`; shares outside the company reach it only once a reviewer releases it, and reviewers see it as before), `listProducts`, `saveProduct`, `deleteProducts`, `importProducts` (its reply lists `warnings` for names that are one word repeated), `serviceStatus` (when the takeoff PC was last seen), `staffDirectory` (names and approved positions, for picking collaborators).
- Concerns: `reportIssue` and `sendBack` take `concerns`, a list of at most 50 points on the version's pages, each `{v, page, label, x, y, text}`. `v` is the version (the latest for an issue, the one in the check for a send-back), `page` counts from 1 and `label` is that page's label, `x` and `y` are an optional spot as fractions of the page from its top left, and `text` runs to 2000 characters. A concern without a page is general. The text and all the concerns together stay within 10000 characters. With concerns, the issue text or the send-back note may be empty. A version or label that no longer matches is refused with `e_state`, anything else malformed with `e_bad_request`. The issue and the send-back's activity entry come back with the concerns as stored; a send-back entry also has its `id` and `v`.
- Approvers: `listPeople`, `approvePosition` (with an optional `position` to set a different one), `rejectPosition` (with a `reason`, sent to the person), `blockPerson` (a block also ends every share the person made that is still running). Each refuses with `e_approver` for anyone not on the Approvers tab, and with `e_own_position` for the approver's own row. `approvePosition` and `rejectPosition` also send `seen`, the position and department the People page showed for the person, and refuse with `e_person_moved` when the person's row no longer matches it.
- Outside people: `me`, `signOutAll`, `endSession`, `listShared`, `acceptShare`, `viewVersion` and `readFile`, each limited to their own shares. `viewVersion` and `readFile` refuse with `e_accept_first` until `acceptShare` has been called for that share.
- Anyone signed in: `clientError`, for errors in the browser.

`serviceStatus` also says `off` once the takeoff PC has been silent for the backend's `workerOffMinutes`. The line telling staff to contact the administrator is the site's own, so the backend sends no contact.

Before Send uploads anything, the page reads `listJobs` again and compares the form with the open projects in it (awaiting, received, counting, questions, checking, ready). Two names match when they are the same once case, accents, spaces and punctuation are set aside and revision marks are taken off the end: a bare number, or a revision word on its own or with a number or letter (rev 2, revision B, version 3, R 2, v3). A file matches when an open project already has one of the same name and size. A project reached through a position comes without its files, so only its name is compared. Any match stops the send with a box naming each project, with a link, and two choices: Send anyway or Go back. When the list cannot be read, the list read before stands in, and with neither the send goes on unchecked.

Uploads go straight to the backend's file storage (Google Drive in the current Apps Script backend) in 8 MB pieces through a resumable upload address from `startUpload`. A piece lost to a broken line, a server error or a busy answer is tried again up to three times, after about 1, 2 and 4 seconds, from what the address says it holds; Send or Add pressed again after a failure goes on with the same project or add and the same addresses, so no file goes up twice. Downloads come back through `readFile` in 8 MB pieces, and every piece is checked again. No file is ever shared by link. The access log gets a `download` row for each read from byte 0, and for the first read of a file in 6 hours that starts part way through (its detail ends with "from byte N"). `viewVersion`, and the first page image read of a version, add one `view` row per person and version in 6 hours (`guest view` for outside people).

The backend and the worker live in a separate private repository with their setup guide.

## Security on a static host

Each script and the stylesheet are linked from `index.html` with `?v=` and a code (for example `?v=20261202b`). GitHub Pages lets browsers keep a file for 10 minutes, so change the code on every link with each update: browsers then fetch the new files together and never run new code with an old stylesheet.

GitHub Pages cannot send security headers, so `index.html` carries a strict content policy as a meta tag and `theme.js` hides the page and breaks out if it is ever loaded inside another site's frame. The session is kept in the tab, or on the device for 30 days when "keep me signed in" is ticked. A tab opened while another tab of the site is signed in, as from a link in an email, asks that tab for its session over a BroadcastChannel (only this site's pages in the same browser hear it) and opens signed in; with no signed-in tab open it opens signed out, so a session kept in the tab still ends once every tab is closed. Signing out in one tab signs out every tab holding the same session. Microsoft sign-in moves the whole page and the backend redeems the code, so the policy needs no Microsoft address.

No drawings, client names, project data, keys or prices belong in this repository.
