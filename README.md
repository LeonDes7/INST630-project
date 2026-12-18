# Internship Application Tracker

Students can add, edit, delete, search, filter and sort internship applications. Each entry has a status, application date, optional follow-up date and notes.

## Run the tracker

Keep index.html, style.css, app.js and applications.json together. Open the folder in VS Code and start Live Server from index.html. Alternatively, run `python -m http.server 8000` in the folder and visit http://localhost:8000/.

Choose **Load sample applications** to fetch three fictional records. Opening the HTML directly from disk can block this request. Loading samples again preserves edits and restores missing samples.

## Privacy

The tracker uses localStorage in the current browser profile and site. Clearing site data deletes saved entries. A local copy and GitHub Pages have separate storage. People sharing the same profile can see the entries. Avoid recording sensitive information.

## Implementation

HTML, CSS Grid and Flexbox, and vanilla JavaScript. The sample loader uses fetch and async/await. No account or API key is required.

OpenAI ChatGPT (Codex) assisted with extracting the sample JSON, implementing and testing the loader, updating accessibility and privacy feedback, formatting and documentation.
