// Store application objects as JSON in the current browser.
const STORAGE_KEY = "inst630-applications-v1";
const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const form = document.querySelector("#application-form");
const message = document.querySelector("#message");
const list = document.querySelector("#application-list");
let applications = [];
let editingId = null;

// Keep unexpected or damaged saved data from breaking the page.
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (
    !Array.isArray(saved) ||
    !saved.every(
      (app) =>
        app &&
        ["id", "company", "position", "date", "followup", "notes"].every(
          (key) => typeof app[key] === "string",
        ) &&
        statuses.includes(app.status),
    )
  )
    throw new Error("Invalid saved data");
  applications = saved;
} catch (error) {
  message.textContent =
    "Saved data could not be loaded. You can still use the tracker in this session.";
}

function saveApplications() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
    return true;
  } catch (error) {
    message.textContent =
      "Browser storage is unavailable or full. Changes will only last for this session.";
    return false;
  }
}

// textContent displays user input as text rather than HTML.
function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function formatDate(value) {
  if (!value) return "Not set";
  const date = new Date(value + "T12:00:00");
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US");
}

function renderApplications() {
  const stats = document.querySelector("#stats");
  stats.replaceChildren();
  const totals = [
    ["Total applications", applications.length],
    ...["Applied", "Interview", "Offer"].map((status) => [
      status,
      applications.filter((app) => app.status === status).length,
    ]),
  ];
  totals.forEach(([label, count]) => {
    const card = element("div", "", "stat");
    card.append(element("strong", count), element("span", label));
    stats.append(card);
  });

  const query = document.querySelector("#search").value.trim().toLowerCase();
  const status = document.querySelector("#filter").value;
  const sort = document.querySelector("#sort").value;
  const matches = applications.filter(
    (app) =>
      (app.company + " " + app.position).toLowerCase().includes(query) &&
      (!status || app.status === status),
  );
  matches.sort((a, b) =>
    sort === "company"
      ? a.company.localeCompare(b.company)
      : sort === "oldest"
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date),
  );
  document.querySelector("#result-count").textContent =
    `Showing ${matches.length} of ${applications.length} applications`;
  list.replaceChildren();
  if (!matches.length)
    list.append(
      element(
        "p",
        applications.length
          ? "No matches. Try a different search or status."
          : "No applications yet. Add your first one or load samples.",
        "empty",
      ),
    );

  matches.forEach((app) => {
    const card = element("article", "", "application");
    const top = element("div", "", "card-top");
    const heading = element("div", "");
    heading.append(element("h3", app.company), element("p", app.position));
    top.append(heading, element("span", app.status, "badge"));
    card.append(
      top,
      element("p", "Application date: " + formatDate(app.date), "muted small"),
      element(
        "p",
        "Follow-up / interview: " + formatDate(app.followup),
        "muted small",
      ),
    );
    if (app.notes) card.append(element("p", app.notes, "notes"));
    const actions = element("div", "", "actions");
    const edit = element("button", "Edit", "secondary");
    edit.type = "button";
    edit.setAttribute("aria-label", `Edit ${app.company} ${app.position}`);
    edit.addEventListener("click", () => editApplication(app));
    const remove = element("button", "Delete", "secondary");
    remove.type = "button";
    remove.setAttribute("aria-label", `Delete ${app.company} ${app.position}`);
    remove.addEventListener("click", () => {
      if (!confirm(`Delete the ${app.position} application at ${app.company}?`))
        return;
      applications = applications.filter((item) => item.id !== app.id);
      if (editingId === app.id) resetForm();
      if (saveApplications()) message.textContent = "Application deleted.";
      renderApplications();
    });
    actions.append(edit, remove);
    card.append(actions);
    list.append(card);
  });
}

function resetForm() {
  editingId = null;
  form.reset();
  document.querySelector("#form-title").textContent = "Add an application";
  document.querySelector("#save").textContent = "Save application";
  document.querySelector("#cancel").hidden = true;
}

function editApplication(app) {
  editingId = app.id;
  ["company", "position", "date", "status", "followup", "notes"].forEach(
    (key) => (form.elements[key].value = app[key]),
  );
  document.querySelector("#form-title").textContent = "Edit application";
  document.querySelector("#save").textContent = "Save changes";
  document.querySelector("#cancel").hidden = false;
  form.elements.company.focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const application = {
    id:
      editingId ||
      Date.now().toString(36) + Math.random().toString(36).slice(2),
  };
  ["company", "position", "date", "status", "followup", "notes"].forEach(
    (key) => (application[key] = data.get(key).trim()),
  );
  if (!application.company || !application.position) {
    message.textContent = "Company and position cannot contain only spaces.";
    return;
  }
  if (editingId)
    applications = applications.map((app) =>
      app.id === editingId ? application : app,
    );
  else applications.push(application);
  if (saveApplications())
    message.textContent =
      "Application saved. Clear filters if you do not see it in the list.";
  resetForm();
  renderApplications();
});

document.querySelector("#cancel").addEventListener("click", resetForm);
document.querySelector("#search").addEventListener("input", renderApplications);
document
  .querySelector("#filter")
  .addEventListener("change", renderApplications);
document.querySelector("#sort").addEventListener("change", renderApplications);
const demo = document.querySelector("#demo");
const feedback = document.querySelector("#sample-feedback");

async function loadSamples() {
  demo.disabled = true;
  feedback.textContent = "Loading sample applications…";
  try {
    const response = await fetch("./applications.json");
    if (!response.ok) throw new Error("Sample request failed");
    const samples = await response.json();
    if (
      !Array.isArray(samples) ||
      !samples.every(
        (app) =>
          app &&
          /^sample-\d+$/.test(app.id) &&
          typeof app.id === "string" &&
          ["company", "position", "date", "followup", "notes"].every(
            (key) => typeof app[key] === "string",
          ) &&
          app.company.trim() &&
          app.position.trim() &&
          app.date &&
          statuses.includes(app.status),
      )
    ) {
      throw new Error("Invalid sample data");
    }
    if (!samples.length) {
      feedback.textContent =
        "The sample file is empty. You can still add your own applications.";
      return;
    }
    // Check the current list after the request so edits made while waiting survive.
    const before = applications.length;
    samples.forEach((sample) => {
      if (!applications.some((app) => app.id === sample.id))
        applications.push(sample);
    });
    const added = applications.length - before;
    if (!added) {
      feedback.textContent = "All samples are already in your list.";
      return;
    }
    const saved = saveApplications();
    renderApplications();
    feedback.textContent =
      "Samples added: " + added + (saved ? "." : " (this session only).");
  } catch (error) {
    feedback.textContent =
      location.protocol === "file:"
        ? "Open index.html with Live Server to load samples."
        : "Could not load samples. Check applications.json and try again.";
  } finally {
    demo.disabled = false;
  }
}
demo.addEventListener("click", loadSamples);
renderApplications();
