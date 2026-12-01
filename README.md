# CountCore TakeOff

Datacore staff send drawings here for a takeoff and get the results back: the BOQ, the completed drawings and the takeoff notes. They can answer questions about the drawings, report an issue and confirm when the output is right.

The site is plain HTML, CSS and JavaScript with no build step. Open `index.html` through any static web server.

## Pages

- The home page is public. It explains what the service does, what comes back, how a job runs, the systems covered, the planned solutions step and where files are kept. Sign-in starts here.
- Terms and rules is public too.
- Your details opens after the first sign-in. Staff give their name, job title and department, and if they choose, a mobile number and office. They also tick that they accept the terms and rules. Nothing else opens until this is done.
- After that, signing in opens the work page: send drawings, see your jobs, open a job. Reviewers also get To check. Everyone gets Records.

## Languages and themes

Every page works in English and Arabic, in light and dark. All text is in `i18n.js`. The Arabic is a first draft for a native reader to check. On a first visit the site follows the browser's language and the system theme; after that it keeps the visitor's choice. `theme.js` sets both before the page paints, so it never flashes the wrong theme or direction.

The font is Archivo, served from `fonts/` with its licence. Arabic text falls back to the system Arabic font.

## Demo mode

While `googleClientId` or `backendUrl` in `config.js` is empty, the site runs as a demo. The demo jobs live only in the visitor's browser, and nothing anyone adds is uploaded. "Reset the demo jobs" puts the example jobs back and keeps the details already entered.

## How a job moves

1. Someone signs in with their @datacore.com.sa Google account, drops the drawings, names the project, ticks the scope and adds their team.
2. The takeoff runs. Questions about the drawings appear on the job page, and anyone on the team can answer them.
3. V1 goes to a reviewer, who releases it to the team or sends it back.
4. The team downloads V1. If something is wrong they report it on the job page, and the fix comes back as V2.
5. When the output is right, someone presses "Received, all good". Seven days later every file for the job is deleted for good. The project name, the dates and the takeoff summary stay under Records.

A reviewer can tick "Keep the drawings for testing" on a job to keep its drawings after that date.

## Settings

The application has its own name and mark (`appName`, `brand/app-mark.svg`). The company using the site shows its logo at the far end of the header and in the footer (`company`, `brand/datacore-logo.svg` and a light copy for the dark header). Another company changes only those lines and files.

Everything else that changes per company is also in `config.js`: the allowed email domain, the Google sign-in client ID, the backend address, the number of days before deletion, the date of the current terms, the department list, the scope list and the company defaults for client specs.

When the terms change, edit them in `i18n.js` and set `termsVersion` to the new date. Everyone is asked to accept them again at their next sign-in.

## Connecting it

The live version needs two things in the company Google Workspace:

- a Google sign-in client ID for this site's address, limited to datacore.com.sa;
- a backend that stores jobs, files and staff details in a shared drive that belongs to the site.

The site posts `{action, token, ...}` to `backendUrl`. The backend must check the Google sign-in token, its audience and the datacore.com.sa domain on every call, and must only return jobs the caller sent or is on the team for. Actions: `me` (returns `{reviewer, name, profile}`), `saveProfile`, `listJobs`, `getJob`, `listRecords`, `createJob`, `startUpload`, `submitJob`, `answerQuestions`, `reportIssue`, `confirmReceipt`, `releaseVersion`, `sendBack`, `setKeepForTesting`, `downloadLink`. Replies are `{ok: true, data}` or `{ok: false, error}`.

Uploads go straight to storage in 8 MB pieces through a resumable upload link from `startUpload`, so large zips do not pass through the backend. This path has not been tested yet, since the backend does not exist yet.

No drawings, client names or job data belong in this repository.
