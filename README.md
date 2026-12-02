# Circle Learning Centre (CLC) Website

English and life-skills learning for youths in Myanmar. This repository contains the public website and the student, teacher and admin portals for Circle Learning Centre.

**Live site:** https://circleedumm-art.github.io/

## Features

- **Public site:** programs, class schedule, enrolment form (with optional scholarship essay), student reviews, how-to videos.
- **Student portal** (`student.html`, 5 tabs: Dashboard / Schedule / Classes / Progress / Settings): iOS-style dashboard (profile, enrolled + completed classes with progress, payment, exam/homework notifications, announcements), Google-Calendar-style weekly schedule with join-meeting (Zoom/Google Meet) + add-to-Google-Calendar/.ics, choose-a-class detail (resources per class + per session, teacher profile, assignments + homework + exams to submit, score/feedback, message teacher, comments on lesson files, video links), progress per class (attendance, scores, certificate after review), settings (mandatory profile first login, edit info, password, payment read-only, report to admin). Homework lives inside Classes.
- **Teacher portal** (`teacher.html`, 6 tabs: Dashboard / Schedule / Classes / Messages / Progress / Settings): iOS-style dashboard, weekly calendar + reschedule (notifies students) + Google Calendar, choose-a-class edit (schedule, meeting link, class + per-session resources as https buttons, enrolled student profiles, assignments + homework + exams add/edit), messages + per-student threads + announcements to classes, progress per class (attendance, grades + homework feedback, CSV gradebook), settings (mandatory profile first login, edit info + teaching profile, password, report to admin; payment read-only, recorded by admin).
- **Admin dashboard** (`admin.html`): enrolments, accounts, classes, announcements, site content, reviews, reports.
- **Bilingual:** English and Burmese (EN / မြန်မာ), light and dark themes.
- **Installable PWA:** service worker, offline page, "Add to Home Screen".
- **Festive decorations** on special days (`festive.js`).

## Tech stack

Plain HTML, CSS and JavaScript (no build step), Firebase Authentication and Cloud Firestore, hosted on GitHub Pages.

## Quick start

1. **Create a Firebase project** with Authentication (Email/Password and Google) and Cloud Firestore.
2. **Edit `firebase-config.js`:**
   - Paste your web app config values.
   - Set `ADMIN_EMAIL` to the one Google account that is admin.
   - Keep `ID_DOMAIN` as the hidden domain used to turn a login ID like `S001` into an email.
3. **Deploy the rules:** copy `firestore.rules` into Firebase Console → Firestore → Rules. Change the admin email inside `isAdmin()` so it matches `ADMIN_EMAIL`.
4. **Run locally:** serve the folder with any static server, for example `python3 -m http.server 8000`, then open `http://localhost:8000`.
5. **Publish:** push to GitHub and enable GitHub Pages for the repository.
6. **First login:** sign in as admin with Google, open the **Site** tab and tap **Load starter programs**, then create teacher and student accounts.

## Security notes

- The Firebase config values are **not secrets**. Your data is protected by `firestore.rules`.
- The admin email must match in `firebase-config.js` and `firestore.rules`.
- Student and teacher accounts are created by the admin only. Guests can only add a pending enrolment.
- Only `https://` links are shown or opened.

## Portal improvements

- Class fees are initialized to **0 MMK (Free)**. Admins can set a fee per class and record payments from the class student list. Payment totals and balances appear in the student portal.
- Alumni can apply to public classes they have not attended. Admins review applications in the Applications tab.
- Completion certificates receive unique certificate numbers and QR links to a public validity check. Students can print or save certificates as PDF from the browser print dialog.
- Myanmar festival dates and decorations are maintained in `festive.js`; update its full moon date tables when official dates are announced.
- Portal announcements are shown as dismissible messages.

## Yearly upkeep

- **Thadingyut decorations:** add next year's full-moon date to `THADINGYUT_FULL_MOON` in `festive.js`.
- **Force a refresh for everyone:** change `VERSION` in `sw.js`.
- **Optional images:** add `logo-dark.png` (dark theme logo) and `signature.png` (certificate signature) next to `logo.png`.
- **Preview a festive day:** add `?decor=christmas` (or `newyear`, `independence`, `thingyan`, `mayday`, `teachers`, `thadingyut`) to any page address.

## File map

| File | Purpose |
|---|---|
| `index.html`, `app.js` | Public website |
| `student.html`, `student.js` | Student portal (5 tabs) |
| `teacher.html`, `teacher.js`, `teacher-homework.js` | Teacher portal (6 tabs) |
| `admin.html`, `admin.js` | Admin dashboard |
| `common.js` | Shared helpers (schedule, attendance, messages, announcements) |
| `defaults.js` | Starter programs |
| `firebase-config.js` | Firebase config, admin email, login domain |
| `firestore.rules` | Database security rules |
| `style.css` | All styling |
| `festive.js`, `ripple.js` | Decorations and click effect |
| `sw.js`, `pwa.js`, `manifest.webmanifest`, `offline.html` | PWA support |
| `404.html` | Redirects old `/CLC-Web/` links |
| `robots.txt`, `sitemap.xml` | Search engine files |

## Contributing

Suggestions and fixes are welcome. Open an issue or pull request. Please keep the site free of build tools, keep both languages in step, and never weaken `firestore.rules`.

## License

Code is released under the [MIT License](LICENSE). The CLC name, logo, signature and program wording are excluded; see the license for details.
