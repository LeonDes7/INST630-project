// Store application objects as JSON in the current browser.
const STORAGE_KEY = "inst630-applications-v1";
const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const form = document.querySelector("#application-form");
const message = document.querySelector("#message");
const list = document.querySelector("#application-list");
let applications = [];
const $ = (selector) => document.querySelector(selector);
const fields = [
  "company",
  "position",
  "date",
  "deadline",
  "status",
  "followup",
  "notes",
  "location",
  "url",
  "mode",
  "pay",
];
let chart;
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
        (app.deadline == null || typeof app.deadline === "string") &&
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

  renderOverview();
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
    top.append(heading, element("span", app.status, "badge " + app.status));
    card.append(
      top,
      element(
        "p",
        dateLabel(app.status) + ": " + formatDate(app.date),
        "muted small",
      ),
      element(
        "p",
        "Application deadline: " + formatDate(app.deadline),
        "muted small",
      ),
      element(
        "p",
        "Follow-up / interview: " + formatDate(app.followup),
        "muted small",
      ),
    );
    const details = [app.location, app.mode, app.pay]
      .filter(Boolean)
      .join(" · ");
    if (details) card.append(element("p", details));
    if (/^https?:\/\//i.test(app.url)) {
      const link = element("a", "View job posting");
      link.href = app.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      card.append(link);
    }
    if (app.notes) card.append(element("p", app.notes, "notes"));
    const actions = element("div", "", "actions");
    const edit = element("button", "Edit", "secondary");
    edit.type = "button";
    edit.setAttribute("aria-label", `Edit ${app.company} ${app.position}`);
    edit.addEventListener("click", () => editApplication(app));
    const remove = element("button", "Delete", "secondary");
    remove.type = "button";
    remove.setAttribute("aria-label", `Delete ${app.company} ${app.position}`);
    remove.addEventListener("click", () =>
      askDelete([app], app.company + " — " + app.position),
    );
    actions.append(edit, remove);
    card.append(actions);
    list.append(card);
  });
}

function dateLabel(status) {
  return status === "Saved" ? "Date saved" : "Application date";
}

function updateDateLabel() {
  $("#date-label").textContent = dateLabel(form.elements.status.value);
}
form.elements.status.addEventListener("change", updateDateLabel);
window.addEventListener("pageshow", updateDateLabel);

function resetForm() {
  editingId = null;
  form.reset();
  updateDateLabel();
  $("details").open = false;
  document.querySelector("#form-title").textContent = "Add an application";
  document.querySelector("#save").textContent = "Save application";
  document.querySelector("#cancel").hidden = true;
}

function editApplication(app) {
  editingId = app.id;
  $("details").open = Boolean(app.location || app.url || app.mode || app.pay);
  fields.forEach((key) => (form.elements[key].value = app[key] ?? ""));
  updateDateLabel();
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
  fields.forEach((key) => (application[key] = data.get(key).trim()));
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

// Keep fictional reminders useful whenever the demo is opened.
function relativeDate(offset) {
  const now = new Date();
  return new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offset),
  )
    .toISOString()
    .slice(0, 10);
}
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
          ["company", "position", "notes"].every(
            (key) => typeof app[key] === "string",
          ) &&
          app.company.trim() &&
          app.position.trim() &&
          Number.isInteger(app.daysAgo) &&
          Number.isInteger(app.followupOffset) &&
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
      if (!applications.some((app) => app.id === sample.id)) {
        const { daysAgo, followupOffset, ...details } = sample;
        applications.push({
          ...details,
          date: relativeDate(-daysAgo),
          deadline: sample.status === "Saved" ? relativeDate(7) : "",
          followup: relativeDate(followupOffset),
        });
      }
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
const colors = ["#829e93", "#22ad9c", "#e79523", "#086344", "#d64658"];
const isSample = (app) => /^sample-\d+$/.test(app.id);
function renderOverview() {
  const counts = statuses.map(
    (status) => applications.filter((app) => app.status === status).length,
  );
  const legend = $("#legend");
  legend.replaceChildren();
  statuses.forEach((status, i) => {
    const row = element("div", status);
    row.style.setProperty("--dot", colors[i]);
    row.append(element("strong", counts[i]));
    legend.append(row);
  });
  if (window.Chart) {
    const data = applications.length ? counts : [1];
    const palette = applications.length ? colors : ["#daf1e6"];
    if (!chart)
      chart = new Chart($("#chart"), {
        type: "doughnut",
        data: {
          datasets: [{ data, backgroundColor: palette, borderWidth: 2 }],
        },
        options: {
          animation: false,
          cutout: "72%",
          events: [],
          plugins: { legend: { display: false } },
        },
      });
    else {
      Object.assign(chart.data.datasets[0], { data, backgroundColor: palette });
      chart.update("none");
    }
  }
  $("#export").disabled = !applications.length;
  $("#purge").hidden = !applications.some(isSample);
  renderAgenda();
}
// Compare local calendar dates without daylight saving offsets.
function renderAgenda() {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const agenda = $("#agenda");
  agenda.replaceChildren();
  applications
    .filter((app) => app.status !== "Rejected")
    .flatMap((app) => {
      const events = [];
      if (
        app.status === "Saved" &&
        app.deadline &&
        Date.parse(app.deadline) >= today
      )
        events.push({ app, date: app.deadline, type: "Application deadline" });
      if (app.followup)
        events.push({ app, date: app.followup, type: "Follow-up / interview" });
      return events;
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach(({ app, date, type }) => {
      const days = (Date.parse(date) - today) / 86400000;
      const label =
        days < 0
          ? "Overdue"
          : days === 0
            ? "Today"
            : days === 1
              ? "Tomorrow"
              : "In " + days + " days";
      const row = element("button", "", "event");
      const info = element("span", app.company);
      info.append(
        element("small", app.position),
        element("small", type + " · " + formatDate(date)),
      );
      row.append(
        info,
        element(
          "span",
          label,
          "badge " +
            (days < 0 ? "Rejected" : days < 2 ? "Interview" : "Applied"),
        ),
      );
      row.onclick = () => editApplication(app);
      agenda.append(row);
    });
  if (!agenda.children.length)
    agenda.append(
      element(
        "p",
        "Add a deadline to a saved position or schedule a follow-up or interview.",
        "empty",
      ),
    );
}
setInterval(renderAgendaIfDateChanged, 60000);
let lastDate = new Date().toDateString();
function renderAgendaIfDateChanged() {
  const date = new Date().toDateString();
  if (lastDate !== date) {
    lastDate = date;
    renderAgenda();
  }
}
function askDelete(items, title) {
  const dialog = $("dialog");
  dialog.returnValue = "";
  $("#question").textContent = "Delete " + title + "?";
  $("#warning").textContent =
    "This permanently removes " +
    items.length +
    " record(s), including any edits.";
  dialog.onclose = () => {
    if (dialog.returnValue !== "delete") return;
    const ids = new Set(items.map((item) => item.id));
    applications = applications.filter((app) => !ids.has(app.id));
    feedback.textContent = "";
    if (ids.has(editingId)) resetForm();
    if (saveApplications())
      message.textContent = "Deleted " + items.length + " record(s).";
    renderApplications();
    $("#search").focus();
  };
  dialog.showModal();
}
$("#purge").onclick = () =>
  askDelete(applications.filter(isSample), "all sample applications");
$("#clear").onclick = () => {
  $("#search").value = "";
  $("#filter").value = "";
  $("#sort").value = "newest";
  renderApplications();
  $("#search").focus();
};
// Quote multiline text and prevent spreadsheet formulas in user-entered fields.
function csvCell(value) {
  let text = String(value ?? "");
  if (/^\s*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
$("#export").onclick = () => {
  const rows = [
    [
      "Company",
      "Position",
      "Application date",
      "Application deadline",
      "Status",
      "Follow-up",
      "Notes",
      "Location",
      "Job URL",
      "Work arrangement",
      "Compensation",
    ],
    ...applications.map((app) => fields.map((key) => app[key])),
  ];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "applications.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  message.textContent = "CSV download started for all applications.";
};
let timeout;
new MutationObserver(() => {
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    if (message.textContent) message.textContent = "";
  }, 5500);
}).observe(message, { childList: true });
renderApplications();
