# Internship Application Tracker

Students can add, edit, delete, search, filter and sort internship applications. Each entry has a status, date saved or application date, optional deadline and follow-up date and notes.

## Run the tracker

Keep index.html, style.css, app.js and applications.json together. Open the folder in VS Code and start Live Server from index.html. Alternatively, run `python -m http.server 8000` in the folder and visit http://localhost:8000/.

Choose **Load sample applications** to fetch three fictional records. Opening the HTML directly from disk can block this request. Loading samples again preserves edits and restores missing samples.

## Privacy

The tracker uses localStorage in the current browser profile and site. Clearing site data deletes saved entries. A local copy and GitHub Pages have separate storage. People sharing the same profile can see the entries. Avoid recording sensitive information.

## Implementation

HTML, CSS Grid and Flexbox, JavaScript and [Chart.js 4.4.9](https://www.chartjs.org/) (MIT, bundled in vendor with its license). The sample loader uses fetch and async/await. No account or API key is required.

OpenAI ChatGPT (Codex) assisted with extracting the sample JSON, implementing and testing the loader, updating accessibility and privacy feedback, formatting and documentation. It also generated the dashboard redesign, chart integration, date reminders, optional job fields, confirmation dialog, sample cleanup, CSV export and browser checks.

## Dashboard

The chart and CSV include every record, including samples, regardless of list filters. Remove samples before exporting personal data. Keep the CSV private because it includes notes. The app does not import CSV files.

The dashboard shows deadlines from today onward only for Saved positions. Follow-ups and interviews, including overdue reminders, appear for every status except Rejected. Select a reminder to edit the application. Clear the date to dismiss it. Past deadlines remain on application cards and in CSV exports. These reminders appear only in the app. Sample dates are relative to the day samples are loaded.
