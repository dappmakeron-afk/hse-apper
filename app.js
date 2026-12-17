// ============================================================
// APP LOGIC — Fieldwise HSE
// Renders the task grid, builds the JHA/Toolbox/PPE tabs for a
// selected task, tracks checklist state, and saves field records
// to localStorage (device-only, no server, no account).
// ============================================================

const STORAGE_KEY = "fieldwise_records_v1";
const STORAGE_KEY_INCIDENTS = "fieldwise_incidents_v1";

const state = {
  currentTask: null,
  checks: { toolbox: {}, ppe: {} },
  signoffs: [],
  toolboxIssues: [],
  incident: null,       // current incident's id when editing an existing one, else null
  incidentSignoffs: [],
  incidentType: "Near-Miss",
  incidentInjury: false,
  incidentEnv: false,
};

// ---------- ICONS (inline SVG, stroke = currentColor) ----------
const ICONS = {
  flame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2c1 3-2 4-2 7a4 4 0 0 0 8 0c0-1-.5-2-1-2 .5 2-1 3-2 3-2 0-2-2-1-4-2 0-4 2-4 5a5 5 0 0 0 10 0c0-5-4-6-6-9 0 0-2 0-2 0z"/></svg>`,
  cylinder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5"/></svg>`,
  triangle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2L2 20h20L12 2z"/><path d="M12 9v5"/><circle cx="12" cy="16.6" r="0.9" fill="currentColor" stroke="none"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none"/></svg>`,
  crane: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21h9"/><path d="M5 21V8l13-3v3"/><path d="M18 8v13"/><path d="M14 21l4-4"/></svg>`,
  shovel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 3l4 4-9 9-4-4z"/><path d="M12 12L4 20"/><path d="M4 20c-1-1-1-3 0-4"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>`,
  clipboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="4" width="14" height="17" rx="1.5"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M8 11h8M8 15h8M8 19h5"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none"/></svg>`,
  spray: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 8h6l1.5 12a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 20z"/><path d="M10 8V5a2 2 0 0 1 4 0v3"/><path d="M4 6h1.5M4 9h1.5M4 12h1.5"/></svg>`,
  brick: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="8" height="5"/><rect x="13" y="5" width="8" height="5"/><rect x="7" y="14" width="8" height="5"/><path d="M3 14h2M19 14h2"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>`,
  truck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="7" width="12" height="9" rx="1"/><path d="M14 10.5h3.5L20 13.5V16h-2"/><circle cx="6.5" cy="18.3" r="1.6"/><circle cx="16.5" cy="18.3" r="1.6"/><path d="M4.3 18.3h.8M14 18.3h1M19 16h-.7"/></svg>`,
  person: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="3.2"/><path d="M5 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/></svg>`,
  anchor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="5" r="2"/><path d="M12 7v13"/><path d="M6 13c0 4 3 6.5 6 7 3-.5 6-3 6-7"/><path d="M4 13h4M16 13h4"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>`,
  badge: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="2.5"/><path d="M8 17c0-2 1.8-3 4-3s4 1 4 3"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2-2z"/></svg>`,
  gas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 17.5a4 4 0 0 1-1-7.9 5 5 0 0 1 9.6-2A4.5 4.5 0 0 1 17 17.5H7z"/><path d="M8 21v-1M12 21.5v-1.5M16 21v-1"/></svg>`,
  droplet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2.5c2.2 3 6 8.7 6 12.3a6 6 0 0 1-12 0c0-3.6 3.8-9.3 6-12.3z"/></svg>`,
  ceiling: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="18" height="10" rx="1"/><path d="M9 4v10M15 4v10M3 9h18"/><path d="M8 18v3M16 18v3"/></svg>`,
  lift: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><rect x="5" y="3" width="14" height="3" rx="1"/><path d="M7 6l10 6M17 6L7 12M7 12l10 6M17 12L7 18"/><rect x="4" y="19" width="16" height="2" rx="1"/></svg>`,
  flask: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 14h9"/></svg>`,
};

// ---------- SIGNATURE PAD ----------
// Fixed internal resolution (independent of on-screen size or
// visibility), so it works even inside a tab that isn't the
// active one yet, and restores cleanly when reopening a record.
function attachSignaturePad(canvas, onChange) {
  const W = canvas.width || 600;
  const H = canvas.height || 200;
  const ctx = canvas.getContext("2d");
  let drawing = false;
  let hasInk = false;

  function paintBlank() {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#17191A";
  }
  paintBlank();

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener("pointerdown", (e) => {
    drawing = true;
    hasInk = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    const p = getPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    e.preventDefault();
  });
  function endStroke() {
    if (!drawing) return;
    drawing = false;
    if (onChange) onChange(hasInk ? canvas.toDataURL("image/png") : null);
  }
  canvas.addEventListener("pointerup", endStroke);
  canvas.addEventListener("pointercancel", endStroke);
  canvas.addEventListener("pointerleave", endStroke);

  canvas._clear = function () {
    paintBlank();
    hasInk = false;
    if (onChange) onChange(null);
  };
  canvas._loadImage = function (dataUrl) {
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, W, H);
      hasInk = true;
    };
    img.src = dataUrl;
  };
  return canvas;
}

// ---------- CREW / WITNESS SIGN-OFF PANEL (shared by task + incident) ----------
function renderSignoffPanel(panelId, signoffsArray, addBtnLabel) {
  const panel = document.getElementById(panelId);
  if (!panel) return;
  panel.innerHTML = `
    <p class="section-label">${addBtnLabel === "task" ? "Have each crew member sign to confirm they were briefed" : "Anyone present can sign to confirm this account"}</p>
    <div class="signoff-rows"></div>
    <button type="button" class="btn-secondary signoff-add-btn" id="${panelId}-add">+ Add signature</button>`;

  function renderRows() {
    const rowsEl = panel.querySelector(".signoff-rows");
    rowsEl.innerHTML = signoffsArray
      .map(
        (s, i) => `
      <div class="signoff-row" data-i="${i}">
        <input type="text" class="signoff-name" placeholder="Name" value="${(s.name || "").replace(/"/g, "&quot;")}" />
        <div class="sig-wrap">
          <canvas class="sig-pad" width="600" height="200"></canvas>
          <div class="sig-actions">
            <button type="button" class="sig-clear">Clear</button>
            <button type="button" class="sig-remove">Remove</button>
          </div>
        </div>
      </div>`
      )
      .join("");

    rowsEl.querySelectorAll(".signoff-row").forEach((row) => {
      const i = Number(row.dataset.i);
      const nameInput = row.querySelector(".signoff-name");
      nameInput.addEventListener("input", () => {
        signoffsArray[i].name = nameInput.value;
      });

      const canvas = row.querySelector(".sig-pad");
      attachSignaturePad(canvas, (dataUrl) => {
        signoffsArray[i].sig = dataUrl;
      });
      if (signoffsArray[i].sig) canvas._loadImage(signoffsArray[i].sig);

      row.querySelector(".sig-clear").addEventListener("click", () => {
        canvas._clear();
        signoffsArray[i].sig = null;
      });
      row.querySelector(".sig-remove").addEventListener("click", () => {
        signoffsArray.splice(i, 1);
        renderRows();
      });
    });
  }

  panel.querySelector(`#${panelId}-add`).addEventListener("click", () => {
    signoffsArray.push({ name: "", sig: null });
    renderRows();
  });

  renderRows();
}
function showView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById("view-" + name).classList.add("active");
  document.querySelectorAll(".navbtn").forEach((b) => {
    if (b.dataset.view === name) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  if (name === "records") { renderRecordsList(); renderIncidentsList(); }
  if (name === "reference") renderReferenceIfNeeded();
  window.scrollTo(0, 0);
}

document.querySelectorAll(".navbtn").forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.view));
});
document.getElementById("backToHome").addEventListener("click", () => showView("home"));

// ---------- HOME: TASK GRID ----------
function renderTaskGrid() {
  const grid = document.getElementById("taskGrid");
  grid.innerHTML = TASK_LIBRARY.map(
    (t) => `
    <button class="task-card" data-id="${t.id}">
      <span class="task-icon">${ICONS[t.icon] || ICONS.info}</span>
      <span>
        <p class="task-card-title">${t.label}</p>
        <p class="task-card-sub">${t.sub}</p>
      </span>
      <span class="task-card-count">${t.hazards.length} hazards</span>
    </button>`
  ).join("");

  grid.querySelectorAll(".task-card").forEach((card) => {
    card.addEventListener("click", () => openTask(card.dataset.id));
  });
}

// ---------- TASK DETAIL ----------
function openTask(id) {
  const task = TASK_LIBRARY.find((t) => t.id === id);
  if (!task) return;
  state.currentTask = task;
  state.checks = { toolbox: {}, ppe: {} };
  state.signoffs = [];
  state.toolboxIssues = [];

  document.getElementById("ticketHead").innerHTML = `
    <p class="ticket-eyebrow">Job Hazard Kit</p>
    <h2 class="ticket-title">${task.label}</h2>
    <p class="ticket-sub">${task.sub}</p>
    <div class="ticket-permits">
      ${
        task.permits.length
          ? task.permits.map((p) => `<span class="permit-chip">${p}</span>`).join("")
          : `<span class="permit-chip none">No standing permit — use judgement / site procedure</span>`
      }
    </div>`;

  renderJHA(task);
  renderToolbox(task);
  renderPPE(task);
  renderSignoffPanel("panel-signoff", state.signoffs, "task");

  // reset tabs to first (scoped to this view, not Reference/Records tabs)
  document.querySelectorAll("#view-task .tab").forEach((t, i) => t.classList.toggle("active", i === 0));
  document.querySelectorAll("#view-task .tabpanel").forEach((p, i) => p.classList.toggle("active", i === 0));

  // reset record fields
  document.getElementById("fieldSite").value = "";
  document.getElementById("fieldSupervisor").value = "";
  if (document.getElementById("fieldPermit")) document.getElementById("fieldPermit").value = "";
  if (document.getElementById("fieldReview")) document.getElementById("fieldReview").value = "";
  document.getElementById("fieldDate").value = new Date().toISOString().slice(0, 10);
  document.getElementById("saveHint").textContent = "";

  showView("task");
}

function renderJHA(task) {
  const panel = document.getElementById("panel-jha");
  panel.innerHTML =
    `<p class="section-label">Sequence of hazards — assess &amp; control before work starts</p>` +
    task.hazards
      .map((h) => {
        const score = riskScore(h.likelihood, h.severity);
        const band = riskBand(score, h.severity);
        return `
      <div class="hazard-card">
        <div class="hazard-top">
          <span class="hazard-title">${h.hazard}</span>
          <span class="risk-badge ${band.cls}">${band.label}</span>
        </div>
        <div class="hazard-scores">
          <span>Likelihood: <b>${h.likelihood}</b></span>
          <span>Severity: <b>${h.severity}</b></span>
          <span>Score: <b>${score}</b></span>
        </div>
        <ul class="control-list">
          ${h.controls.map((c) => `<li>${c}</li>`).join("")}
        </ul>
        <div class="why-box">${ICONS.info}<span>${h.why}</span></div>
      </div>`;
      })
      .join("");
}

function tbiEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tbiId() {
  return "tbi_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function tbiSuggestions(task) {
  const cfg = (typeof TASK_ISSUES !== "undefined" && TASK_ISSUES[task.id]) || { specific: [], generic: [] };
  const specific = cfg.specific.map((s, i) => ({
    key: "s" + i,
    issue: s.issue,
    rec: "Prevent: " + s.prevent + " If it happens: " + s.respond
  }));
  const generic = cfg.generic
    .map((id) => JOB_ISSUES_GENERIC.find((g) => g.id === id))
    .filter(Boolean)
    .map((g) => ({ key: "g_" + g.id, issue: g.title, rec: g.short }));
  return { specific, generic };
}

function tbiPrintHtml() {
  const items = state.toolboxIssues.filter((i) => (i.issue || "").trim() || (i.rec || "").trim());
  return (
    `<p class="section-label">Issues raised and recommendations</p>` +
    (items.length
      ? `<ol class="tbi-print-list">${items
          .map(
            (i) =>
              `<li><b>${tbiEsc(i.issue || "—")}</b><br>${tbiEsc(i.rec || "")}${
                i.by ? `<br><i>Raised by: ${tbiEsc(i.by)}</i>` : ""
              }</li>`
          )
          .join("")}</ol>`
      : `<p class="cswp-legend">None recorded.</p>`)
  );
}

function renderToolboxIssues(task) {
  const host = document.getElementById("tbIssues");
  if (!host || typeof TASK_ISSUES === "undefined") return;
  const sug = tbiSuggestions(task);
  const bySrc = {};
  sug.specific.concat(sug.generic).forEach((s) => (bySrc[s.key] = s));
  const added = new Set(state.toolboxIssues.map((i) => i.src).filter(Boolean));
  const sugCard = (s) => `
    <div class="tbi-sug">
      <div class="tbi-sug-txt"><b>${tbiEsc(s.issue)}</b><span class="tbi-sub">${tbiEsc(s.rec)}</span></div>
      <button type="button" class="mini-btn" data-sug="${s.key}" ${added.has(s.key) ? "disabled" : ""}>${added.has(s.key) ? "Added ✓" : "+ Add"}</button>
    </div>`;
  const rows = state.toolboxIssues
    .map(
      (i) => `
    <div class="tbi-row" data-id="${i.id}">
      <label class="field"><span>Issue</span>
        <textarea rows="2" data-f="issue" placeholder="What could go wrong, or what has the crew raised?">${tbiEsc(i.issue)}</textarea></label>
      <label class="field"><span>Recommendation / action agreed</span>
        <textarea rows="4" data-f="rec" placeholder="What we will do to prevent it, and what to do if it happens">${tbiEsc(i.rec)}</textarea></label>
      <label class="field"><span>Raised by (optional)</span>
        <input type="text" data-f="by" value="${tbiEsc(i.by)}" placeholder="Name or role" /></label>
      <button type="button" class="mini-btn danger" data-del="${i.id}">Remove</button>
    </div>`
    )
    .join("");
  const nAdded = state.toolboxIssues.length;

  host.innerHTML =
    `<div class="tbi-editor">` +
    `<p class="section-label" style="margin-top:24px;">Issues &amp; recommendations for today's job</p>` +
    `<p class="cswp-legend"><b>Issues</b> are the hazards, problems or concerns for today's job — including anything the crew raises. <b>Recommendations</b> are the actions, controls or rules agreed to prevent or fix each one. Add the suggestions that apply, edit them, and add your own.</p>` +
    `<p class="cswp-sub" style="margin-top:14px;">Likely on this job${nAdded ? ` · ${nAdded} agreed below` : ""}</p>` +
    sug.specific.map(sugCard).join("") +
    `<details class="tbi-more"><summary>More that can happen on any job (${sug.generic.length})</summary>${sug.generic.map(sugCard).join("")}</details>` +
    `<p class="cswp-sub" style="margin-top:18px;">Agreed for today's talk (${nAdded})</p>` +
    (rows || `<p class="cswp-none">Nothing added yet. Add the issues the crew raises, and the action agreed for each.</p>`) +
    `<button type="button" class="btn-secondary" id="tbiAddBlank" style="margin-top:8px;">+ Add your own issue</button>` +
    `</div>` +
    `<div class="tbi-print" id="tbiPrint">${tbiPrintHtml()}</div>`;

  host.onclick = (ev) => {
    const t = ev.target.closest("[data-sug], [data-del], #tbiAddBlank");
    if (!t) return;
    if (t.dataset.sug) {
      const s = bySrc[t.dataset.sug];
      if (s && !state.toolboxIssues.some((i) => i.src === s.key))
        state.toolboxIssues.push({ id: tbiId(), issue: s.issue, rec: s.rec, by: "", src: s.key });
      renderToolboxIssues(task);
    } else if (t.dataset.del) {
      state.toolboxIssues = state.toolboxIssues.filter((i) => i.id !== t.dataset.del);
      renderToolboxIssues(task);
    } else if (t.id === "tbiAddBlank") {
      state.toolboxIssues.push({ id: tbiId(), issue: "", rec: "", by: "", src: "" });
      renderToolboxIssues(task);
      const ta = host.querySelectorAll(".tbi-row textarea[data-f='issue']");
      if (ta.length) ta[ta.length - 1].focus();
    }
  };
  host.oninput = (ev) => {
    const f = ev.target.dataset && ev.target.dataset.f;
    if (!f) return;
    const row = ev.target.closest(".tbi-row");
    const item = row && state.toolboxIssues.find((i) => i.id === row.dataset.id);
    if (!item) return;
    item[f] = ev.target.value;
    const pr = document.getElementById("tbiPrint");
    if (pr) pr.innerHTML = tbiPrintHtml();
  };
}

function renderIssuesReference() {
  const panel = document.getElementById("refpanel-issues");
  if (!panel || typeof JOB_ISSUES_GENERIC === "undefined") return;
  const card = (title, body) => `<div class="ref-card"><p class="ref-card-title">${title}</p>${body}</div>`;
  const li = (arr) => `<ul class="cswp-consider">${arr.map((t) => `<li>${t}</li>`).join("")}</ul>`;
  const generic = JOB_ISSUE_CATEGORIES.map((cat, ci) => {
    const items = JOB_ISSUES_GENERIC.filter((g) => g.cat === ci);
    return (
      `<p class="section-label" style="margin-top:22px;">${cat}</p>` +
      items
        .map((g) =>
          card(
            g.title,
            `<p class="ref-card-desc"><b>Prevent:</b> ${g.prevent}</p><p class="ref-card-desc"><b>If it happens:</b> ${g.respond}</p><p class="ref-card-when"><b>Then:</b> ${g.report}</p>`
          )
        )
        .join("")
    );
  }).join("");
  const options = TASK_LIBRARY.map((t) => `<option value="${t.id}">${t.label}</option>`).join("");

  panel.innerHTML =
    `<p class="cswp-legend">Problems that can come up alongside a job, how to prevent them, and what to do if they happen. The same suggestions appear in each task's Toolbox Talk, where the crew can add them to the talk and record their own. This is general guidance — it does not replace first aid training, your site's emergency plan or medical advice.</p>` +
    card(
      "Before any job — be ready",
      li([
        "Who is the first aider, and where is the first aid kit?",
        "How will we raise the alarm and call for help — phone, radio, the site emergency number?",
        "What is the route to the nearest medical facility?",
        "Where is the muster point, and what do the alarms sound like?",
        "Does the job need a rescue plan (height, confined space, trench, water), and who is trained and equipped for it?",
        "Does everyone know that anyone can stop the job?"
      ])
    ) +
    card(
      "When something goes wrong — the order",
      li([
        "<b>Stop</b> the work.",
        "<b>Make safe</b> — don't create a second casualty.",
        "<b>Get help</b> — first aider, supervisor, the site emergency number.",
        "<b>Look after people</b> before equipment.",
        "<b>Report</b> it the same shift, and leave the scene as it is if anyone is seriously hurt.",
        "<b>Record</b> it — the Incident / Near-Miss report, and the issue and action in the toolbox talk."
      ])
    ) +
    `<p class="section-label" style="margin-top:22px;">By job — what to expect</p>` +
    `<label class="field"><select id="issuesJobSelect"><option value="">Choose a job…</option>${options}</select></label>` +
    `<div id="issuesJobList"></div>` +
    generic;

  const sel = document.getElementById("issuesJobSelect");
  if (sel)
    sel.addEventListener("change", () => {
      const out = document.getElementById("issuesJobList");
      const cfg = TASK_ISSUES[sel.value];
      if (!sel.value || !cfg) {
        out.innerHTML = "";
        return;
      }
      out.innerHTML =
        cfg.specific
          .map((s) =>
            card(s.issue, `<p class="ref-card-desc"><b>Prevent:</b> ${s.prevent}</p><p class="ref-card-desc"><b>If it happens:</b> ${s.respond}</p>`)
          )
          .join("") +
        `<p class="cswp-legend" style="margin-top:10px;">Also be ready for: ${cfg.generic
          .map((id) => (JOB_ISSUES_GENERIC.find((g) => g.id === id) || {}).title)
          .filter(Boolean)
          .join(" · ")}. Each is covered below.</p>`;
    });
}

function renderToolbox(task) {
  const panel = document.getElementById("panel-toolbox");
  panel.innerHTML =
    `<p class="section-label">Read aloud &amp; confirm with the crew</p>` +
    `<ul class="check-list" id="toolboxList">` +
    task.toolboxTalk
      .map(
        (item, i) => `
      <li class="check-item" data-key="tb-${i}">
        <span class="check-box"></span>
        <span class="check-label">${item}</span>
      </li>`
      )
      .join("") +
    `</ul>` +
    `<div id="tbIssues"></div>`;
  wireChecklist("toolboxList", "toolbox");
  renderToolboxIssues(task);
}

function renderPPE(task) {
  const panel = document.getElementById("panel-ppe");
  panel.innerHTML =
    `<p class="section-label">Confirm before work starts</p>` +
    `<ul class="check-list" id="ppeList">` +
    task.ppe
      .map(
        (item, i) => `
      <li class="check-item" data-key="ppe-${i}">
        <span class="check-box"></span>
        <span class="check-label">${item}</span>
      </li>`
      )
      .join("") +
    `</ul>` +
    renderSiteMatrixCard(task) +
    renderPermitCard(task);
  wireChecklist("ppeList", "ppe");
}

function renderPermitCard(task) {
  if (typeof TASK_PERMIT_MAP === "undefined") return "";
  const m = TASK_PERMIT_MAP[task.id];
  if (!m) return "";
  const chips = (arr) =>
    arr && arr.length ? `<div class="cswp-row">${arr.map((x) => `<span class="permit-chip">${x}</span>`).join("")}</div>` : "";
  const consider = (arr) =>
    arr && arr.length
      ? `<ul class="cswp-consider">${arr
          .map((x) => {
            const i = x.indexOf(" — ");
            return i > -1 ? `<li><b>${x.slice(0, i)}</b> — ${x.slice(i + 3)}</li>` : `<li><b>${x}</b></li>`;
          })
          .join("")}</ul>`
      : "";
  const typeChips = chips((m.t || []).concat(m.to ? ["Other: " + m.to] : []));
  const none = `<p class="cswp-none">No box for this one.</p>`;

  return (
    `<p class="section-label" style="margin-top:22px;">Safe Work Permit — suggested boxes (CSWP-style)</p>` +
    `<div class="ref-card cswp-card">` +
    `<p class="cswp-legend">A starting point worked out from this task's hazards, for whoever fills in or checks the permit. Solid tags usually apply; the list under each heading is "consider if". The issuer and competent person decide what is ticked.</p>` +
    `<p class="ref-card-title">Section 2 — Task type</p>` +
    (typeChips || none) +
    (m.tc && m.tc.length ? `<p class="cswp-sub">Also consider</p>${consider(m.tc)}` : "") +
    `<p class="ref-card-title">Section 6 — Safety precautions / PPE</p>` +
    (m.p && m.p.length ? chips(m.p) : none) +
    (m.pc && m.pc.length ? `<p class="cswp-sub">Consider if</p>${consider(m.pc)}` : "") +
    `<p class="ref-card-title">Section 7 — Specific hazards</p>` +
    (m.h && m.h.length ? chips(m.h) : `<p class="cswp-none">No printed hazard box is a clear match.</p>`) +
    (m.hc && m.hc.length ? `<p class="cswp-sub">Consider if</p>${consider(m.hc)}` : "") +
    (m.o ? `<p class="cswp-other"><b>Other Hazards — State:</b> ${m.o}</p>` : "") +
    (m.n ? `<div class="ref-card-act">${ICONS.info}<span>${m.n}</span></div>` : "") +
    `<p class="cswp-foot">Leaving a Section 7 box blank is not an all-clear — the permit's own wording says a hazard that isn't identified there still exists. Section 5 (separate PTW/LOA needed?) and the details in Section 11 are decided with the permit issuer.</p>` +
    `</div>`
  );
}

function matrixChips(ppe) {
  return `<div class="cswp-row">${ppe.map((x) => `<span class="permit-chip">${x}</span>`).join("")}</div>`;
}

function renderSiteMatrixCard(task) {
  if (typeof SITE_PPE_MATRIX === "undefined" || typeof SITE_MATRIX_LINKS === "undefined") return "";
  const names = SITE_MATRIX_LINKS[task.id];
  if (!names || !names.length) return "";
  const rows = [];
  SITE_PPE_MATRIX.groups.forEach((g) =>
    g.rows.forEach((r) => {
      if (names.includes(r.task)) rows.push({ group: g.name, row: r });
    })
  );
  if (!rows.length) return "";
  return (
    `<p class="section-label" style="margin-top:22px;">Example site PPE matrix — for this kind of job</p>` +
    `<div class="ref-card cswp-card">` +
    `<p class="cswp-legend">One power-generation plant's wall matrix, for comparison with your checklist above. Your host site's own matrix and permit govern — add anything it requires that isn't on your checklist.</p>` +
    rows
      .map(
        (x) =>
          `<p class="ref-card-title">${x.row.task}</p><p class="cswp-sub">${x.group}</p>${matrixChips(x.row.ppe)}`
      )
      .join("") +
    `</div>`
  );
}

function renderSiteMatrixReference() {
  if (typeof SITE_PPE_MATRIX === "undefined") return "";
  const M = SITE_PPE_MATRIX;
  const allRows = M.groups.reduce((acc, g) => acc.concat(g.rows), []);
  const onEvery = M.columns.filter((c) => allRows.every((r) => r.ppe.includes(c)));
  const onNone = M.columns.filter((c) => !allRows.some((r) => r.ppe.includes(c)));
  const noEar = allRows.filter((r) => !r.ppe.includes("Ear muffs / plugs")).map((r) => r.task);
  const list = (arr) => arr.join(", ");
  const groups = M.groups
    .map(
      (g) =>
        `<p class="cswp-sub" style="margin-top:14px;">${g.name}</p>` +
        g.rows
          .map(
            (r) => `
    <div class="ref-card">
      <p class="ref-card-title">${r.task}</p>
      ${matrixChips(r.ppe)}
    </div>`
          )
          .join("")
    )
    .join("");
  return (
    `<p class="section-label" style="margin-top:26px;">Example site PPE matrix — task by task, from a power-generation plant's wall board. One site's standard: your host site's own matrix and permit govern</p>` +
    groups +
    `<div class="ref-card">
      <p class="ref-card-title">Reading across this matrix</p>
      <ul class="cswp-consider">
        <li><b>On every row:</b> ${list(onEvery)}. Treat these as that site's baseline.</li>
        <li><b>Hearing protection</b> is marked on every row except: ${list(noEar) || "none"}.</li>
        <li><b>Marked on no row:</b> ${list(onNone) || "none"}. Escape sets are carried or kept at points rather than assigned to a task.</li>
        <li><b>Not on the board</b> but in the Fieldwise PPE Guide: insulated and arc-rated electrical gloves, cut- and impact-resistant gloves, welding helmets and flotation devices. Fieldwise task cards still pick these up where the hazard calls for them.</li>
        <li><b>Arc flash:</b> the full arc flash suit with hood is marked only for removing HV switchgear. For other live work, select arc-rated clothing from the equipment's arc flash label or study rather than assuming a category.</li>
        <li><b>Confined space:</b> no respirator is marked — respiratory protection there depends on gas testing and the atmosphere, as set by the permit and the Confined Space task.</li>
      </ul>
    </div>`
  );
}

function wireChecklist(listId, group) {
  const list = document.getElementById(listId);
  list.querySelectorAll(".check-item").forEach((item) => {
    const key = item.dataset.key;
    item.addEventListener("click", () => {
      const on = !state.checks[group][key];
      state.checks[group][key] = on;
      item.classList.toggle("done", on);
      item.querySelector(".check-box").classList.toggle("checked", on);
    });
  });
}

// ---------- TABS ----------
document.getElementById("tabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  document.querySelectorAll("#view-task .tab").forEach((t) => t.classList.toggle("active", t === btn));
  document
    .querySelectorAll("#view-task .tabpanel")
    .forEach((p) => p.classList.toggle("active", p.id === "panel-" + btn.dataset.tab));
  if (btn.dataset.tab === "signoff") renderSignoffPanel("panel-signoff", state.signoffs, "task");
});

// ---------- PDF EXPORT (browser print → Save as PDF) ----------
document.getElementById("exportPdfBtn").addEventListener("click", () => {
  const task = state.currentTask;
  if (!task) return;

  const site = document.getElementById("fieldSite").value.trim() || "—";
  const supervisor = document.getElementById("fieldSupervisor").value.trim() || "—";
  const permitNo = (document.getElementById("fieldPermit") ? document.getElementById("fieldPermit").value.trim() : "") || "—";
  const reviewDue = (document.getElementById("fieldReview") ? document.getElementById("fieldReview").value : "") || "—";
  const date = document.getElementById("fieldDate").value || new Date().toISOString().slice(0, 10);
  const generated = new Date().toLocaleString();

  document.getElementById("printHeader").innerHTML = `
    <p class="ph-app">Fieldwise — HSE Field Companion</p>
    <h1>${task.label} — Field Record</h1>
    <div class="ph-meta">
      <span>Site: <b>${site}</b></span>
      <span>Supervisor: <b>${supervisor}</b></span>
      <span>Permit / WO: <b>${permitNo}</b></span>
      <span>Review due: <b>${reviewDue}</b></span>
      <span>Date: <b>${date}</b></span>
      <span>Generated: <b>${generated}</b></span>
    </div>
    <div class="ph-permits">
      ${task.permits.length ? "Permits required: " + task.permits.join(", ") : "No standing permit required"}
    </div>`;

  window.print();
});

// ---------- REFERENCE LIBRARY (PPE / Tools / OSH Act) ----------
function renderPPEReference() {
  const panel = document.getElementById("refpanel-ppe");
  panel.innerHTML = PPE_LIBRARY.map(
    (item) => `
    <div class="ref-card">
      <p class="ref-card-title">${item.name}</p>
      <p class="ref-card-desc">${item.description}</p>
      <p class="ref-card-when"><b>When to use:</b> ${item.whenToUse}</p>
      ${typeof PPE_PERMIT_BOX !== "undefined" && PPE_PERMIT_BOX[item.name] ? `<p class="ref-card-when"><b>On a safe work permit:</b> ${PPE_PERMIT_BOX[item.name]}</p>` : ""}
      ${item.act ? `<div class="ref-card-act">${ICONS.info}<span>${item.act}</span></div>` : ""}
    </div>`
  ).join("") + renderSiteMatrixReference();
}

function renderToolsReference() {
  const panel = document.getElementById("refpanel-tools");
  panel.innerHTML = TOOLS_LIBRARY.map((tool) => {
    const isHot = tool.classification.toLowerCase().startsWith("hot");
    const badgeCls = isHot ? "class-hot" : "class-cold";
    return `
    <div class="ref-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${tool.name}</p>
        <span class="class-badge ${badgeCls}">${tool.classification}</span>
      </div>
      <p class="ref-card-desc">${tool.classificationNote}</p>
      <p class="ref-card-when"><b>PPE required:</b> ${tool.ppe.join(" · ")}</p>
      <p class="ref-card-when"><b>Watch for:</b> ${tool.hazardNote}</p>
    </div>`;
  }).join("");
}

function renderOshActReference() {
  const panel = document.getElementById("refpanel-act");
  panel.innerHTML =
    `<p class="section-label">OSH Act Chapter 88:08 — plain-language summary, section numbers for lookup</p>` +
    OSH_ACT_REFERENCE.map(
      (ref) => `
    <div class="ref-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${ref.title}</p>
        <span class="act-badge">${ref.section}</span>
      </div>
      <p class="ref-card-desc">${ref.text}</p>
    </div>`
    ).join("") +
    `<p class="ref-footnote">Summarised from the unofficial consolidated Act (Ministry of the Attorney General and Legal Affairs, updated to 31 Dec 2016). Always check the current authorised text at rgd.legalaffairs.gov.tt before relying on this for a legal or disciplinary matter.</p>`;
}

function nfpaScale(key, cls) {
  const s = NFPA_704[key];
  return `
    <div class="nfpa-scale">
      <div class="nfpa-scale-h nfpa-${cls}">${s.title} <span class="nfpa-scale-c">— ${s.colour}</span></div>
      <p class="nfpa-scale-sub">${s.sub}</p>
      ${s.rows
        .map(
          (r) => `
      <div class="nfpa-row">
        <span class="nfpa-num nfpa-${cls}">${r.n}</span>
        <div class="nfpa-txt">
          <b>${r.board}</b>
          <span class="nfpa-sub">${key === "health" ? "Board's recommended protection: " : "Board's explanation: "}${r.guide}</span>
          <span class="nfpa-sub"><i>NFPA 704:</i> ${r.std}</span>
        </div>
      </div>`
        )
        .join("")}
    </div>`;
}

function renderNfpaCard() {
  if (typeof NFPA_704 === "undefined") return "";
  const diamond = `<svg class="nfpa-diamond" viewBox="0 0 220 220" role="img" aria-label="NFPA 704 diamond: fire in red at the top, health in blue on the left, reactivity in yellow on the right, special hazards in white at the bottom">
    <polygon points="110,10 160,60 110,110 60,60" fill="#C0304F" stroke="#111" stroke-width="2"/>
    <polygon points="10,110 60,60 110,110 60,160" fill="#2B5FA8" stroke="#111" stroke-width="2"/>
    <polygon points="210,110 160,60 110,110 160,160" fill="#E8A736" stroke="#111" stroke-width="2"/>
    <polygon points="110,210 60,160 110,110 160,160" fill="#FFFFFF" stroke="#111" stroke-width="2"/>
    <text x="110" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Arial, sans-serif">FIRE</text>
    <text x="58" y="114" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" font-family="Arial, sans-serif">HEALTH</text>
    <text x="160" y="114" text-anchor="middle" font-size="9" font-weight="700" fill="#1C1E1F" font-family="Arial, sans-serif">REACTIVITY</text>
    <text x="110" y="164" text-anchor="middle" font-size="10" font-weight="700" fill="#1C1E1F" font-family="Arial, sans-serif">SPECIAL</text>
  </svg>`;
  const bar = `<div class="nfpa-bar" aria-label="Colour bar format of the same four hazards">
    <div class="nfpa-bar-r nfpa-health"><span class="nfpa-dot"></span>HEALTH HAZARD</div>
    <div class="nfpa-bar-r nfpa-fire"><span class="nfpa-dot"></span>FIRE HAZARD</div>
    <div class="nfpa-bar-r nfpa-react"><span class="nfpa-dot"></span>REACTIVITY</div>
    <div class="nfpa-bar-r nfpa-spec">SPECIFIC HAZARD</div>
  </div>`;
  const special = NFPA_704.special
    .map((x) => `<li><b>${x.symbol}</b> — ${x.meaning} <span class="nfpa-status">${x.status}</span></li>`)
    .join("");
  return (
    `<p class="section-label" style="margin-top:26px;">NFPA 704 hazard diamond and colour bar — how to read a hazard rating sign</p>` +
    `<div class="ref-card nfpa-card">
      <p class="ref-card-desc">The diamond you see on tanks, store doors and drum labels. Four colours, each with a number from <b>0 (no hazard)</b> to <b>4 (severe)</b> — except the white square, which holds a symbol, not a number.</p>
      <div class="nfpa-figs">
        <div class="nfpa-fig">${diamond}</div>
        <div class="nfpa-fig">${bar}<p class="nfpa-cap">The same four colours as a bar. Each coloured row has a circle for its number, and the white row is for the special-hazard symbol.</p></div>
      </div>
      <p class="ref-card-title">Reading it in three steps</p>
      <ol class="nfpa-steps">
        <li><b>Find the colour</b> — blue is health, red is fire, yellow is reactivity, white is special hazards. On the diamond, red is at the top, blue on the left, yellow on the right and white at the bottom.</li>
        <li><b>Read the number</b> — 0 is the least hazard and 4 the most. A 3 or 4 means stop and find out more.</li>
        <li><b>Check the white square</b> for a symbol such as OX, W or SA.</li>
      </ol>
    </div>` +
    nfpaScale("health", "health") +
    nfpaScale("fire", "fire") +
    nfpaScale("reactivity", "react") +
    `<div class="ref-card">
      <p class="ref-card-title">Special hazards (white square)</p>
      <ul class="cswp-consider">${special}</ul>
    </div>` +
    `<div class="ref-card">
      <p class="ref-card-title">Using the sign at work</p>
      <ul class="cswp-consider">${NFPA_704.atWork.map((t) => `<li>${t}</li>`).join("")}</ul>
      <p class="term-src">The rating lists and colour bar are transcribed from a wall rating guide. Where the board's wording is simpler than the standard — the health "recommended protection" column, the flash-point shortcuts for fire, and some of the special symbols — the card shows the NFPA 704 meaning alongside it. Check the current edition of NFPA 704 for the official text.</p>
    </div>`
  );
}

function renderSdsAndPictograms() {
  const sds = SDS_SECTIONS.map(
    (s) => `
    <div class="ref-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${s.title}</p>
        <span class="act-badge">Section ${s.n}</span>
      </div>
      <p class="ref-card-desc">${s.text}</p>
    </div>`
  ).join("");
  const pics = GHS_PICTOGRAMS.map(
    (p) => `
    <div class="ref-card">
      <p class="ref-card-title">${p.name}</p>
      <p class="ref-card-desc">${p.covers}</p>
    </div>`
  ).join("");
  return (
    `<p class="section-label" style="margin-top:22px;">How to read a Safety Data Sheet — the 16 sections</p>` +
    `<div class="ref-card"><ul class="control-list">${SDS_TIPS.map((t) => `<li>${t}</li>`).join("")}</ul></div>` +
    sds +
    `<p class="section-label" style="margin-top:22px;">Hazard pictograms on chemical labels</p>` +
    `<div class="ref-card"><p class="ref-card-desc">A pictogram is a black symbol on a white background inside a red diamond border, and each one represents a specific type of hazard. The pictogram on the label comes from the chemical's hazard classification, and each pictogram appears only once on a label. Source: OSHA Quick Card 3491 (US wording; same symbol set as the UN GHS).</p></div>` +
    pics
  );
}

function renderChemicalsReference() {
  const panel = document.getElementById("refpanel-chemicals");
  panel.innerHTML =
    `<p class="section-label">Common substances on a T&T petrochemical estate — not a substitute for the product's own SDS</p>` +
    CHEMICALS_LIBRARY.map(
      (c) => `
    <div class="ref-card">
      <p class="ref-card-title">${c.name}</p>
      <p class="ref-card-desc"><b>${c.hazardClass}</b></p>
      <p class="ref-card-when"><b>Signs of exposure:</b> ${c.exposureSigns}</p>
      <p class="ref-card-when"><b>Immediate response:</b> ${c.immediateResponse}</p>
      <p class="ref-card-when"><b>Incompatible with:</b> ${c.incompatible}</p>
      <div class="ref-card-act">${ICONS.info}<span>${c.note}</span></div>
    </div>`
    ).join("") +
    renderNfpaCard() +
    renderSdsAndPictograms() +
    renderAgencyChemicalGuidance() +
    `<p class="ref-footnote">Always defer to the specific product's Safety Data Sheet for exact figures, first-aid measures, and handling requirements — this is a quick-recognition reference, not a replacement for it.</p>`;
}

function renderEmaReference() {
  const panel = document.getElementById("refpanel-ema");
  panel.innerHTML =
    `<p class="section-label">Environmental Management Act Ch. 35:05 — separate legislation from the OSH Act, regulating environmental impact rather than workplace safety</p>` +
    EMA_REFERENCE.map(
      (ref) => `
    <div class="ref-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${ref.title}</p>
        <span class="act-badge">${ref.section}</span>
      </div>
      <p class="ref-card-desc">${ref.text}</p>
    </div>`
    ).join("") +
    `<p class="ref-footnote">Summarised from the unofficial consolidated Act, updated to 31 Dec 2016. Environmental notification (EMA) is in addition to, not instead of, any OSH Act accident notification or your site's emergency response procedure.</p>`;
}

function renderWeatherReference() {
  const panel = document.getElementById("refpanel-weather");
  const hs = WEATHER_REFERENCE.heatStress;
  const lt = WEATHER_REFERENCE.lightning;
  panel.innerHTML = `
    <div class="ref-card">
      <p class="ref-card-title">${hs.title}</p>
      <p class="ref-card-desc">${hs.intro}</p>
      <p class="ref-card-when"><b>Early signs:</b> ${hs.earlySigns.join(" · ")}</p>
      <p class="ref-card-when"><b>Severe signs (emergency):</b> ${hs.severeSigns.join(" · ")}</p>
      <ul class="control-list">${hs.response.map((r) => `<li>${r}</li>`).join("")}</ul>
      <div class="ref-card-act">${ICONS.info}<span>Prevention: ${hs.prevention.join(" · ")}</span></div>
    </div>
    <div class="ref-card">
      <p class="ref-card-title">${lt.title}</p>
      <p class="ref-card-desc">${lt.intro}</p>
      <p class="ref-card-when"><b>Stop-work triggers:</b></p>
      <ul class="control-list">${lt.triggers.map((t) => `<li>${t}</li>`).join("")}</ul>
      <p class="ref-card-when"><b>Actions:</b></p>
      <ul class="control-list">${lt.actions.map((a) => `<li>${a}</li>`).join("")}</ul>
    </div>`;
}

function renderIncidentReference() {
  const panel = document.getElementById("refpanel-incident");
  const inv = INCIDENT_INVESTIGATION;
  panel.innerHTML = `
    <div class="ref-card">
      <p class="ref-card-title">${inv.title}</p>
      <p class="ref-card-desc">${inv.intro}</p>
    </div>` +
    inv.steps.map(
      (s, i) => `
    <div class="ref-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${i + 1}. ${s.title}</p>
      </div>
      <p class="ref-card-desc">${s.description}</p>
    </div>`
    ).join("") +
    `<div class="ref-card">
      <p class="ref-card-title">Worked example — the 5 Whys</p>
      <p class="ref-card-desc"><b>Issue:</b> ${inv.example.issue}</p>
      <ul class="control-list">${inv.example.chain.map((c) => `<li>${c}</li>`).join("")}</ul>
    </div>`;
}

function swatchStyle(item) {
  if (item.swatch === "stripes") {
    return `background: repeating-linear-gradient(45deg, ${item.hex1}, ${item.hex1} 8px, ${item.hex2} 8px, ${item.hex2} 16px);`;
  }
  return `background: ${item.hex};`;
}

function renderBarricadesReference() {
  const panel = document.getElementById("refpanel-barricades");
  panel.innerHTML =
    `<p class="section-label">Tape colour guide — general safety-sign convention used across plant sites</p>` +
    TAPE_COLOURS.map(
      (t) => `
    <div class="ref-card">
      <div class="tape-row">
        <span class="tape-swatch" style="${swatchStyle(t)}"></span>
        <p class="ref-card-title" style="margin:0;">${t.colour}</p>
      </div>
      <p class="ref-card-desc"><b>${t.meaning}</b></p>
      <p class="ref-card-when">${t.example}</p>
    </div>`
    ).join("") +
    `<p class="section-label" style="margin-top:22px;">Barricade specifications</p>` +
    BARRICADE_SPECS.map(
      (b) => `
    <div class="ref-card">
      <p class="ref-card-title">${b.title}</p>
      <p class="ref-card-desc">${b.text}</p>
    </div>`
    ).join("") +
    `<div class="ref-card">
      <p class="ref-card-title">Best practices</p>
      <ul class="control-list">${BARRICADE_PRACTICES.map((p) => `<li>${p}</li>`).join("")}</ul>
    </div>`;
}

function termCard(t, showCat) {
  const aka = t.aka && t.aka.length ? `<p class="term-aka">Also: ${t.aka.join(" · ")}</p>` : "";
  return `
    <div class="ref-card term-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${t.term}</p>
        ${showCat ? `<span class="act-badge">${GLOSSARY_CATEGORIES[t.cat]}</span>` : ""}
      </div>
      ${aka}
      <p class="ref-card-desc">${t.meaning}</p>
      <p class="ref-card-when"><b>On site:</b> ${t.onsite}</p>
      <p class="term-src">${t.src}</p>
    </div>`;
}

function termMatches(t, q) {
  const hay = (t.term + " " + (t.aka || []).join(" ") + " " + t.meaning + " " + t.onsite).toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

function renderTermsList(query) {
  const q = (query || "").trim();
  if (!q) {
    return (
      `<p class="cswp-legend">${GLOSSARY.length} terms</p>` +
      GLOSSARY_CATEGORIES.map((name, ci) => {
        const items = GLOSSARY.filter((t) => t.cat === ci);
        return items.length
          ? `<p class="section-label" style="margin-top:18px;">${name}</p>` + items.map((t) => termCard(t, false)).join("")
          : "";
      }).join("")
    );
  }
  const hits = GLOSSARY.filter((t) => termMatches(t, q));
  return hits.length
    ? `<p class="cswp-legend">${hits.length} of ${GLOSSARY.length} terms</p>` + hits.map((t) => termCard(t, true)).join("")
    : `<p class="empty-state">No term matches "${q.replace(/</g, "&lt;")}". Try a shorter word, or the abbreviation.</p>`;
}

const AGENCY_STATUS_LABELS = {
  "not-reportable": "not reportable",
  "immediate-48h": "immediate + 48 h notice",
  "4-day": "4-day notice",
  "disease": "disease notice"
};

function renderAgencyNotifyGuide() {
  const el = document.getElementById("agencyNotifyGuide");
  if (!el || typeof AGENCY === "undefined") return;
  el.innerHTML =
    `<ul class="cswp-consider">${AGENCY.reporting.map((r) => `<li><b>${r.what}</b> (${r.rule}) — ${r.when}</li>`).join("")}</ul>` +
    `<p class="cswp-foot">Hotline ${AGENCY.contacts.hotline}. After a death or critical injury, leave the scene as it is (s.47). The details the Agency asks for are listed on the Agency Forms tab in Reference.</p>`;
}

function renderAgencyChemicalGuidance() {
  if (typeof AGENCY === "undefined") return "";
  return (
    `<p class="section-label" style="margin-top:26px;">The OSH Agency's guidance on chemicals</p>` +
    AGENCY.chemicals
      .map(
        (c) =>
          `<div class="ref-card"><p class="ref-card-title">${c.title}</p><ul class="cswp-consider">${c.items
            .map((t) => `<li>${t}</li>`)
            .join("")}</ul></div>`
      )
      .join("")
  );
}

function renderAgencyReference() {
  const panel = document.getElementById("refpanel-agency");
  if (!panel || typeof AGENCY === "undefined") return;
  const li = (arr) => `<ul class="cswp-consider">${arr.map((t) => `<li>${t}</li>`).join("")}</ul>`;
  const card = (title, badge, body) =>
    `<div class="ref-card"><div class="ref-card-top"><p class="ref-card-title">${title}</p>${
      badge ? `<span class="act-badge">${badge}</span>` : ""
    }</div>${body}</div>`;
  const label = (t, first) => `<p class="section-label" style="margin-top:${first ? 0 : 24}px;">${t}</p>`;
  const c = AGENCY.contacts;

  panel.innerHTML =
    `<p class="cswp-legend">Summaries from the OSH Agency's forms and brochures page (osha.gov.tt). The Agency's own forms and the current Act are the authority — where an item says it was not read, open it on the Agency's site.</p>` +
    label("Reporting to the OSH Agency — what, who and when", true) +
    AGENCY.reporting
      .map((r) => card(r.what, r.rule, `<p class="ref-card-desc"><b>Who:</b> ${r.who}</p><p class="ref-card-desc"><b>When:</b> ${r.when}</p>`))
      .join("") +
    card("Critical injury — the definition", "s.46", `<p class="ref-card-desc">An injury that:</p>${li(AGENCY.critical)}`) +
    card(
      "What the Agency's accident form asks for",
      "Sections A–F",
      AGENCY.gather.map((g) => `<p class="ref-card-title" style="margin-top:12px;">${g.h}</p>${li(g.items)}`).join("") +
        `<p class="cswp-foot">Fieldwise's incident report holds most of Section B. Collect the rest as you go — it is much easier than reconstructing it afterwards.</p>`
    ) +
    card(
      "Contacts for reporting",
      "",
      `<ul class="cswp-consider"><li><b>Hotline:</b> ${c.hotline}</li><li><b>Telephone:</b> ${c.tel}</li><li><b>Fax:</b> ${c.fax}</li><li><b>Email:</b> ${c.email}</li><li><b>Address:</b> ${c.address}</li></ul><p class="cswp-foot">${c.note}</p>`
    ) +
    label("The Agency's five-step risk assessment — and where Fieldwise fits") +
    AGENCY.five_steps
      .map((s) => card(s.step, "", `<p class="ref-card-desc">${s.text}</p><p class="ref-card-when"><b>In Fieldwise:</b> ${s.fieldwise}</p>`))
      .join("") +
    label("Forms on the Agency's page") +
    AGENCY.forms
      .map((f) =>
        card(f.name, f.ref, `<p class="ref-card-desc">${f.text}</p><p class="term-src">${f.read ? "Read for this summary." : "Not read — open it on the Agency's site."}</p>`)
      )
      .join("") +
    label("Brochures — and where they landed in Fieldwise") +
    AGENCY.brochures
      .map((b) => card(b.name, "", `<p class="ref-card-desc">${b.where}</p><p class="term-src">${b.read ? "Read for Fieldwise." : "Not read."}</p>`))
      .join("");
}

function renderTermsReference() {
  const panel = document.getElementById("refpanel-terms");
  if (!panel || typeof GLOSSARY === "undefined") return;
  panel.innerHTML =
    `<p class="section-label">Site slang and working vocabulary — what the words mean and how they apply</p>` +
    `<p class="cswp-legend">Some of these are standard terms and some are site slang that differs between companies. Each entry says where the meaning was confirmed; where it says "common industry usage", ask what your site means by it.</p>` +
    `<input type="search" class="search-input" id="termsSearch" placeholder="Search a term — e.g. head knocker, SRL, hole watch, DBB..." />` +
    `<div id="termsList">${renderTermsList("")}</div>`;
  const box = document.getElementById("termsSearch");
  if (box)
    box.addEventListener("input", () => {
      document.getElementById("termsList").innerHTML = renderTermsList(box.value);
    });
}

function renderLiftingReference() {
  const panel = document.getElementById("refpanel-lifting");
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const now = new Date();
  const monthsSince =
    (now.getFullYear() - LIFTING_CYCLE_START.year) * 12 + (now.getMonth() - LIFTING_CYCLE_START.monthIndex);
  const periodIdx = Math.floor(monthsSince / 6);
  const n = LIFTING_COLOUR_SEQUENCE.length;

  function periodInfo(idx) {
    const startMonthAbs = LIFTING_CYCLE_START.monthIndex + idx * 6;
    const start = new Date(LIFTING_CYCLE_START.year, startMonthAbs, 1);
    const end = new Date(LIFTING_CYCLE_START.year, startMonthAbs + 6, 0);
    const colour = LIFTING_COLOUR_SEQUENCE[((idx % n) + n) % n];
    return {
      colour,
      label: MONTHS[start.getMonth()] + " " + start.getFullYear() + " \u2013 " + MONTHS[end.getMonth()] + " " + end.getFullYear()
    };
  }

  function card(idx, badge) {
    const p = periodInfo(idx);
    return `
    <div class="ref-card">
      <div class="ref-card-top">
        <div class="tape-row" style="margin:0;">
          <span class="tape-swatch" style="background:${p.colour.hex};"></span>
          <p class="ref-card-title" style="margin:0;">${p.colour.name}</p>
        </div>
        ${badge ? `<span class="act-badge">${badge}</span>` : ""}
      </div>
      <p class="ref-card-desc"><b>${p.colour.ral}</b> &middot; ${p.label}</p>
    </div>`;
  }

  const upcoming = [1, 2, 3].map((i) => card(periodIdx + i, "")).join("");

  panel.innerHTML =
    `<p class="section-label">Lifting appliance &amp; sling colour code — T&amp;T energy sector (Energy Chamber Advisory #36/2026)</p>` +
    card(periodIdx, "CURRENT PERIOD") +
    `<p class="section-label" style="margin-top:22px;">Coming periods</p>` +
    upcoming +
    `<div class="ref-card">
      <p class="ref-card-title">About this code</p>
      <p class="ref-card-desc">The Energy Chamber of Trinidad &amp; Tobago advises all contractors, service companies and operators in the energy sector that, since 1 June 2020, the colour coding for certification of portable lifting appliances and accessories, including slings, follows RAL colour codes. The colour changes every six months and the four-colour pattern repeats on a two-year cycle.</p>
      <div class="ref-card-act">${ICONS.info}<span>This is an industry advisory, not part of the OSH Act. It does not say here how the colour is applied (tag, band or paint) or the inspection interval — follow your site's lifting procedure and your certifying body. Phone screens do not show RAL colours accurately: check against the physical RAL chart or the Chamber's advisory, and confirm the current advisory with the Energy Chamber (energy.tt) before relying on this for acceptance or rejection of gear. The current period shown above is worked out from this device's date.</span></div>
    </div>`;
}

function renderPtwReference() {
  const panel = document.getElementById("refpanel-ptw");
  if (!panel) return;
  panel.innerHTML =
    `<p class="section-label">Permit-to-Work is an industry practice, not an OSH Act term — cited sections show where the Act backs a specific requirement</p>` +
    PTW_REFERENCE.map(
      (ref) => `
    <div class="ref-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${ref.title}</p>
        ${ref.section ? `<span class="act-badge">${ref.section}</span>` : ""}
      </div>
      <p class="ref-card-desc">${ref.text}</p>
    </div>`
    ).join("") +
    (typeof CSWP_REFERENCE !== "undefined"
      ? `<p class="section-label" style="margin-top:22px;">Reading a Contractors' Safe Work Permit (CSWP-style form) — section by section, and where Fieldwise fits. Forms differ between sites: use this as a guide and read your own permit's printed wording</p>` +
        CSWP_REFERENCE.map(
          (ref) => `
    <div class="ref-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${ref.title}</p>
        ${ref.section ? `<span class="act-badge">${ref.section}</span>` : ""}
      </div>
      <p class="ref-card-desc">${ref.text}</p>
    </div>`
        ).join("")
      : "") +
    `<p class="ref-footnote">Legal citations from the OSH Act Ch. 88:08 (unofficial consolidated text). Always check rgd.legalaffairs.gov.tt for the current authorised text before relying on this for a legal or disciplinary matter.</p>`;
}

function renderEmergencyReference() {
  const panel = document.getElementById("refpanel-emergency");
  if (!panel) return;
  panel.innerHTML =
    `<p class="section-label">Alarm tones and muster arrangements are set by your own site's emergency plan and vary by estate — confirm the real codes, this is general guidance only</p>` +
    EMERGENCY_RESPONSE_REFERENCE.map(
      (ref) => `
    <div class="ref-card">
      <div class="ref-card-top">
        <p class="ref-card-title">${ref.title}</p>
        ${ref.section ? `<span class="act-badge">${ref.section}</span>` : ""}
      </div>
      <p class="ref-card-desc">${ref.text}</p>
    </div>`
    ).join("") +
    `<p class="ref-footnote">Legal citations from the OSH Act Ch. 88:08 (unofficial consolidated text). Always check rgd.legalaffairs.gov.tt for the current authorised text before relying on this for a legal or disciplinary matter.</p>`;
}

document.getElementById("refTabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  document.querySelectorAll("#refTabs .tab").forEach((t) => t.classList.toggle("active", t === btn));
  document
    .querySelectorAll("#view-reference .tabpanel")
    .forEach((p) => p.classList.toggle("active", p.id === "refpanel-" + btn.dataset.reftab));
});

// ---------- SAVE RECORD ----------
document.getElementById("saveRecordBtn").addEventListener("click", () => {
  const task = state.currentTask;
  if (!task) return;

  const signedCrew = state.signoffs.filter((s) => s.sig).map((s) => s.name || "Signature");

  const record = {
    id: "rec_" + Date.now(),
    taskId: task.id,
    taskLabel: task.label,
    site: document.getElementById("fieldSite").value.trim(),
    supervisor: document.getElementById("fieldSupervisor").value.trim(),
    permitNo: document.getElementById("fieldPermit") ? document.getElementById("fieldPermit").value.trim() : "",
    reviewDue: document.getElementById("fieldReview") ? document.getElementById("fieldReview").value : "",
    toolboxIssues: state.toolboxIssues
      .filter((i) => (i.issue || "").trim() || (i.rec || "").trim())
      .map((i) => ({ issue: i.issue, rec: i.rec, by: i.by })),
    date: document.getElementById("fieldDate").value || new Date().toISOString().slice(0, 10),
    savedAt: new Date().toISOString(),
    toolboxChecked: Object.values(state.checks.toolbox).filter(Boolean).length,
    toolboxTotal: task.toolboxTalk.length,
    ppeChecked: Object.values(state.checks.ppe).filter(Boolean).length,
    ppeTotal: task.ppe.length,
    hazardCount: task.hazards.length,
    permits: task.permits,
    crewSigned: signedCrew,
  };

  const records = loadRecords();
  records.unshift(record);
  saveRecords(records);

  const hint = document.getElementById("saveHint");
  hint.textContent = "Saved to this device.";
  setTimeout(() => (hint.textContent = ""), 3000);
});

// ---------- RECORDS STORAGE ----------
function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}
function saveRecords(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    console.error("Could not save — device storage may be full.", e);
  }
}
function deleteRecord(id) {
  saveRecords(loadRecords().filter((r) => r.id !== id));
  renderRecordsList();
}

function renderRecordsList() {
  const all = loadRecords();
  const query = (document.getElementById("recordsSearch").value || "").trim().toLowerCase();
  const records = query
    ? all.filter((r) =>
        [r.taskLabel, r.site, r.supervisor, r.permitNo, (r.toolboxIssues || []).map((i) => (i.issue || "") + " " + (i.rec || "")).join(" ")].some((f) => (f || "").toLowerCase().includes(query))
      )
    : all;

  const list = document.getElementById("recordsList");
  const empty = document.getElementById("recordsEmpty");

  if (!records.length) {
    list.innerHTML = "";
    empty.style.display = "block";
    empty.textContent = query
      ? "No records match that search."
      : `No records saved yet. Generate a task card and tap "Save as field record."`;
    return;
  }
  empty.style.display = "none";

  list.innerHTML = records
    .map(
      (r) => `
    <div class="record-card" data-id="${r.id}">
      <div class="record-card-top">
        <span class="record-card-title">${r.taskLabel}</span>
        <span class="record-card-date">${r.date}</span>
      </div>
      <div class="record-card-meta">
        ${r.site ? r.site + " · " : ""}${r.supervisor ? r.supervisor + " · " : ""}${r.permitNo ? "Permit/WO " + r.permitNo + " · " : ""}${r.reviewDue ? (r.reviewDue < new Date().toISOString().slice(0, 10) ? "Review OVERDUE (" + r.reviewDue + ") · " : "Review due " + r.reviewDue + " · ") : ""}
        ${r.hazardCount} hazards · Toolbox ${r.toolboxChecked}/${r.toolboxTotal} · PPE ${r.ppeChecked}/${r.ppeTotal}${r.toolboxIssues && r.toolboxIssues.length ? " · " + r.toolboxIssues.length + (r.toolboxIssues.length === 1 ? " issue" : " issues") + " noted" : ""}${
        r.crewSigned && r.crewSigned.length ? ` · ${r.crewSigned.length} crew signed` : ""
      }
      </div>
      <div class="record-card-actions">
        <button class="mini-btn" data-action="reopen" data-id="${r.id}">Reopen task</button>
        <button class="mini-btn danger" data-action="delete" data-id="${r.id}">Delete</button>
      </div>
    </div>`
    )
    .join("");

  list.querySelectorAll("[data-action='delete']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm("Delete this saved record? This can't be undone.")) deleteRecord(btn.dataset.id);
    });
  });
  list.querySelectorAll("[data-action='reopen']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const rec = records.find((r) => r.id === btn.dataset.id);
      if (rec) openTask(rec.taskId);
    });
  });
}

document.getElementById("recordsSearch").addEventListener("input", renderRecordsList);

// ---------- RECORDS SUB-TABS (Field Records / Incidents) ----------
document.getElementById("recordsSubTabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  document.querySelectorAll("#recordsSubTabs .tab").forEach((t) => t.classList.toggle("active", t === btn));
  document
    .querySelectorAll("#view-records .tabpanel")
    .forEach((p) => p.classList.toggle("active", p.id === "recordspanel-" + btn.dataset.recordstab));
  if (btn.dataset.recordstab === "incidents") renderIncidentsList();
});

// ============================================================
// INCIDENT / NEAR-MISS REPORTING — its own module, independent
// of the 16-task JHA flow, since a near-miss doesn't always map
// to a specific task.
// ============================================================

function resetIncidentForm() {
  state.incident = null;
  state.incidentSignoffs = [];
  state.incidentType = "Near-Miss";
  state.incidentInjury = false;
  state.incidentEnv = false;

  document.querySelectorAll("#incidentTypePicker .type-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.itype === "Near-Miss")
  );
  document.getElementById("incSite").value = "";
  document.getElementById("incDate").value = new Date().toISOString().slice(0, 10);
  document.getElementById("incTime").value = new Date().toTimeString().slice(0, 5);
  document.getElementById("incReportedBy").value = "";
  document.getElementById("incDescription").value = "";
  document.getElementById("incCause").value = "";
  document.getElementById("incActions").value = "";
  document.getElementById("incInjuryDetails").value = "";
  document.getElementById("incInjuryDetails").style.display = "none";
  document.getElementById("incEnvDetails").value = "";
  document.getElementById("incEnvDetails").style.display = "none";
  if (document.getElementById("incAgency")) document.getElementById("incAgency").value = "";
  if (document.getElementById("incAgencyRef")) document.getElementById("incAgencyRef").value = "";

  document.querySelectorAll("#incInjuryToggle .yn-btn").forEach((b) => b.classList.toggle("active", b.dataset.yn === "no"));
  document.querySelectorAll("#incEnvToggle .yn-btn").forEach((b) => b.classList.toggle("active", b.dataset.yn === "no"));

  document.getElementById("incidentSaveHint").textContent = "";
  renderSignoffPanel("incidentSignoffPanel", state.incidentSignoffs, "incident");
}

function loadIncidentIntoForm(rec) {
  state.incident = rec.id;
  state.incidentSignoffs = (rec.signoffs || []).map((s) => ({ name: s.name, sig: s.sig }));
  state.incidentType = rec.type;
  state.incidentInjury = rec.injury;
  state.incidentEnv = rec.envRelease;

  document.querySelectorAll("#incidentTypePicker .type-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.itype === rec.type)
  );
  document.getElementById("incSite").value = rec.site || "";
  document.getElementById("incDate").value = rec.date || "";
  document.getElementById("incTime").value = rec.time || "";
  document.getElementById("incReportedBy").value = rec.reportedBy || "";
  document.getElementById("incDescription").value = rec.description || "";
  document.getElementById("incCause").value = rec.cause || "";
  document.getElementById("incActions").value = rec.actions || "";
  document.getElementById("incInjuryDetails").value = rec.injuryDetails || "";
  document.getElementById("incInjuryDetails").style.display = rec.injury ? "block" : "none";
  document.getElementById("incEnvDetails").value = rec.envDetails || "";
  document.getElementById("incEnvDetails").style.display = rec.envRelease ? "block" : "none";
  if (document.getElementById("incAgency")) document.getElementById("incAgency").value = rec.agency || "";
  if (document.getElementById("incAgencyRef")) document.getElementById("incAgencyRef").value = rec.agencyRef || "";

  document.querySelectorAll("#incInjuryToggle .yn-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.yn === (rec.injury ? "yes" : "no"))
  );
  document.querySelectorAll("#incEnvToggle .yn-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.yn === (rec.envRelease ? "yes" : "no"))
  );

  document.getElementById("incidentSaveHint").textContent = "";
  renderSignoffPanel("incidentSignoffPanel", state.incidentSignoffs, "incident");
}

function openIncidentForm(existingRecord) {
  if (existingRecord) loadIncidentIntoForm(existingRecord);
  else resetIncidentForm();
  showView("incident");
}

document.getElementById("newIncidentBtn").addEventListener("click", () => openIncidentForm(null));
document.getElementById("backToRecordsFromIncident").addEventListener("click", () => showView("records"));

// type picker
document.getElementById("incidentTypePicker").addEventListener("click", (e) => {
  const btn = e.target.closest(".type-btn");
  if (!btn) return;
  document.querySelectorAll("#incidentTypePicker .type-btn").forEach((b) => b.classList.toggle("active", b === btn));
  state.incidentType = btn.dataset.itype;
});

// yes/no toggles
function wireYesNoToggle(toggleId, detailsId, stateKey) {
  document.getElementById(toggleId).addEventListener("click", (e) => {
    const btn = e.target.closest(".yn-btn");
    if (!btn) return;
    document.querySelectorAll(`#${toggleId} .yn-btn`).forEach((b) => b.classList.toggle("active", b === btn));
    const isYes = btn.dataset.yn === "yes";
    state[stateKey] = isYes;
    document.getElementById(detailsId).style.display = isYes ? "block" : "none";
  });
}
wireYesNoToggle("incInjuryToggle", "incInjuryDetails", "incidentInjury");
wireYesNoToggle("incEnvToggle", "incEnvDetails", "incidentEnv");
renderAgencyNotifyGuide();

// ---------- SAVE INCIDENT ----------
document.getElementById("saveIncidentBtn").addEventListener("click", () => {
  const record = {
    id: state.incident || "inc_" + Date.now(),
    type: state.incidentType,
    site: document.getElementById("incSite").value.trim(),
    date: document.getElementById("incDate").value || new Date().toISOString().slice(0, 10),
    time: document.getElementById("incTime").value,
    reportedBy: document.getElementById("incReportedBy").value.trim(),
    description: document.getElementById("incDescription").value.trim(),
    cause: document.getElementById("incCause").value.trim(),
    actions: document.getElementById("incActions").value.trim(),
    injury: state.incidentInjury,
    injuryDetails: document.getElementById("incInjuryDetails").value.trim(),
    envRelease: state.incidentEnv,
    envDetails: document.getElementById("incEnvDetails").value.trim(),
    agency: document.getElementById("incAgency") ? document.getElementById("incAgency").value : "",
    agencyRef: document.getElementById("incAgencyRef") ? document.getElementById("incAgencyRef").value.trim() : "",
    signoffs: state.incidentSignoffs.filter((s) => s.sig),
    savedAt: new Date().toISOString(),
  };

  const incidents = loadIncidents();
  const existingIndex = incidents.findIndex((r) => r.id === record.id);
  if (existingIndex >= 0) incidents[existingIndex] = record;
  else incidents.unshift(record);
  saveIncidents(incidents);
  state.incident = record.id;

  const hint = document.getElementById("incidentSaveHint");
  hint.textContent = "Saved to this device.";
  setTimeout(() => (hint.textContent = ""), 3000);
});

// ---------- INCIDENT PDF EXPORT ----------
document.getElementById("exportIncidentPdfBtn").addEventListener("click", () => {
  const type = state.incidentType;
  const site = document.getElementById("incSite").value.trim() || "—";
  const date = document.getElementById("incDate").value || "—";
  const time = document.getElementById("incTime").value || "—";
  const reportedBy = document.getElementById("incReportedBy").value.trim() || "—";
  const description = document.getElementById("incDescription").value.trim() || "—";
  const cause = document.getElementById("incCause").value.trim();
  const actions = document.getElementById("incActions").value.trim() || "—";
  const injury = document.getElementById("incInjuryToggle").querySelector(".yn-btn.active").dataset.yn === "yes";
  const injuryDetails = document.getElementById("incInjuryDetails").value.trim();
  const envRelease = document.getElementById("incEnvToggle").querySelector(".yn-btn.active").dataset.yn === "yes";
  const envDetails = document.getElementById("incEnvDetails").value.trim();
  const agencySel = document.getElementById("incAgency");
  const agencyLabel = agencySel && agencySel.value ? agencySel.options[agencySel.selectedIndex].text : "";
  const agencyRef = document.getElementById("incAgencyRef") ? document.getElementById("incAgencyRef").value.trim() : "";
  const generated = new Date().toLocaleString();

  const signedRows = state.incidentSignoffs
    .filter((s) => s.sig)
    .map(
      (s) => `<div class="ph-sig-row"><img src="${s.sig}" alt="signature" /><p class="ph-sig-name">${s.name || "Signature"}</p></div>`
    )
    .join("");

  document.getElementById("incidentPrintHeader").innerHTML = `
    <p class="ph-app">Fieldwise — HSE Field Companion</p>
    <h1>${type} Report</h1>
    <div class="ph-meta">
      <span>Site: <b>${site}</b></span>
      <span>Date: <b>${date}</b></span>
      <span>Time: <b>${time}</b></span>
      <span>Reported by: <b>${reportedBy}</b></span>
      <span>Generated: <b>${generated}</b></span>
    </div>

    <div class="ph-section">
      <p class="ph-section-title">What happened</p>
      <p>${description}</p>
    </div>
    ${cause ? `<div class="ph-section"><p class="ph-section-title">Immediate cause</p><p>${cause}</p></div>` : ""}
    <div class="ph-section">
      <p class="ph-section-title">Immediate actions taken</p>
      <p>${actions}</p>
    </div>
    <div class="ph-section">
      <p class="ph-section-title">Injury</p>
      <p>${injury ? "Yes — " + (injuryDetails || "no further details recorded") : "No"}</p>
    </div>
    <div class="ph-section">
      <p class="ph-section-title">Environmental release</p>
      <p>${envRelease ? "Yes — " + (envDetails || "no further details recorded") : "No"}</p>
    </div>
    ${agencyLabel ? `<div class="ph-section"><p class="ph-section-title">OSH Agency notification</p><p>${agencyLabel}${agencyRef ? " — " + agencyRef : ""}</p></div>` : ""}
    ${signedRows ? `<div class="ph-section"><p class="ph-section-title">Witness / Crew Sign-Off</p>${signedRows}</div>` : ""}`;

  window.print();
});

// ---------- INCIDENTS STORAGE ----------
function loadIncidents() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_INCIDENTS)) || [];
  } catch {
    return [];
  }
}
function saveIncidents(incidents) {
  try {
    localStorage.setItem(STORAGE_KEY_INCIDENTS, JSON.stringify(incidents));
  } catch (e) {
    console.error("Could not save — device storage may be full.", e);
  }
}
function deleteIncident(id) {
  saveIncidents(loadIncidents().filter((r) => r.id !== id));
  renderIncidentsList();
}

function renderIncidentsList() {
  const all = loadIncidents();
  const query = (document.getElementById("incidentsSearch").value || "").trim().toLowerCase();
  const incidents = query
    ? all.filter((r) =>
        [r.type, r.site, r.description, r.reportedBy].some((f) => (f || "").toLowerCase().includes(query))
      )
    : all;

  const list = document.getElementById("incidentsList");
  const empty = document.getElementById("incidentsEmpty");

  if (!incidents.length) {
    list.innerHTML = "";
    empty.style.display = "block";
    if (query) empty.textContent = "No incident/near-miss reports match that search.";
    return;
  }
  empty.style.display = "none";

  list.innerHTML = incidents
    .map((r) => {
      const badgeCls = r.type === "Incident" ? "class-hot" : r.type === "Near-Miss" ? "class-cold" : "";
      const excerpt = (r.description || "").slice(0, 90) + ((r.description || "").length > 90 ? "…" : "");
      return `
    <div class="record-card" data-id="${r.id}">
      <div class="record-card-top">
        <span class="record-card-title"><span class="class-badge ${badgeCls}" style="margin-right:6px;">${r.type}</span></span>
        <span class="record-card-date">${r.date}${r.time ? " " + r.time : ""}</span>
      </div>
      <div class="record-card-meta">
        ${r.site ? r.site + " · " : ""}${r.reportedBy ? "Reported by " + r.reportedBy + " · " : ""}${
        r.injury ? "Injury reported · " : ""
      }${r.envRelease ? "Environmental release · " : ""}${r.agency ? "OSH Agency: " + (AGENCY_STATUS_LABELS[r.agency] || r.agency) + " · " : ""}${r.signoffs && r.signoffs.length ? r.signoffs.length + " signed" : ""}
      </div>
      <div class="record-card-meta">${excerpt}</div>
      <div class="record-card-actions">
        <button class="mini-btn" data-action="view" data-id="${r.id}">View / Edit</button>
        <button class="mini-btn danger" data-action="delete" data-id="${r.id}">Delete</button>
      </div>
    </div>`;
    })
    .join("");

  list.querySelectorAll("[data-action='delete']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm("Delete this incident report? This can't be undone.")) deleteIncident(btn.dataset.id);
    });
  });
  list.querySelectorAll("[data-action='view']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const rec = incidents.find((r) => r.id === btn.dataset.id);
      if (rec) openIncidentForm(rec);
    });
  });
}

document.getElementById("incidentsSearch").addEventListener("input", renderIncidentsList);

// ============================================================
// BACKUP / RESTORE
// Everything lives in localStorage on this one device only.
// This lets an officer export both field records and incident
// reports to a single JSON file (to email/save/AirDrop off the
// phone) and import that file back in — on this device or a
// replacement one. Import is additive/merge-only: it adds any
// record whose id isn't already present and never overwrites or
// deletes existing data, so a bad or partial file can't wipe a
// device.
// ============================================================
const BACKUP_APP_ID = "fieldwise-hse-backup";
const BACKUP_VERSION = 1;

function buildBackupPayload() {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    records: loadRecords(),
    incidents: loadIncidents(),
  };
}

function timestampForFilename() {
  return new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
}

function downloadBackup() {
  const payload = buildBackupPayload();
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fieldwise-backup-${timestampForFilename()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Adds any record/incident whose id isn't already on this device.
// Never overwrites or removes anything that's already here.
function mergeBackupData(payload) {
  const incomingRecords = Array.isArray(payload && payload.records) ? payload.records : [];
  const incomingIncidents = Array.isArray(payload && payload.incidents) ? payload.incidents : [];

  const existingRecords = loadRecords();
  const existingIncidents = loadIncidents();

  const existingRecordIds = new Set(existingRecords.map((r) => r.id));
  const existingIncidentIds = new Set(existingIncidents.map((r) => r.id));

  const newRecords = incomingRecords.filter((r) => r && r.id && !existingRecordIds.has(r.id));
  const newIncidents = incomingIncidents.filter((r) => r && r.id && !existingIncidentIds.has(r.id));

  if (newRecords.length) saveRecords([...newRecords, ...existingRecords]);
  if (newIncidents.length) saveIncidents([...newIncidents, ...existingIncidents]);

  return {
    addedRecords: newRecords.length,
    addedIncidents: newIncidents.length,
    skippedRecords: incomingRecords.length - newRecords.length,
    skippedIncidents: incomingIncidents.length - newIncidents.length,
  };
}

function setBackupStatus(msg, isError) {
  const el = document.getElementById("backupStatus");
  if (!el) return;
  el.textContent = msg;
  el.style.color = isError ? "#e35b5b" : "";
}

function initBackupUI() {
  const exportBtn = document.getElementById("exportBackupBtn");
  const importBtn = document.getElementById("importBackupBtn");
  const importInput = document.getElementById("importBackupInput");
  if (!exportBtn || !importBtn || !importInput) return;

  exportBtn.addEventListener("click", () => {
    try {
      downloadBackup();
      setBackupStatus("Backup file downloaded.");
    } catch (e) {
      console.error(e);
      setBackupStatus("Couldn't create the backup file.", true);
    }
  });

  importBtn.addEventListener("click", () => importInput.click());

  importInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      let payload;
      try {
        payload = JSON.parse(reader.result);
      } catch (err) {
        setBackupStatus("That file isn't valid JSON — couldn't read it.", true);
        return;
      }

      if (payload.app !== BACKUP_APP_ID) {
        const proceed = confirm(
          "This file doesn't look like a Fieldwise backup. Try to import it anyway?"
        );
        if (!proceed) return;
      }

      try {
        const result = mergeBackupData(payload);
        renderRecordsList();
        renderIncidentsList();
        const skipped = result.skippedRecords + result.skippedIncidents;
        setBackupStatus(
          `Added ${result.addedRecords} field record(s) and ${result.addedIncidents} incident report(s).` +
            (skipped ? ` Skipped ${skipped} already on this device.` : "")
        );
      } catch (err) {
        console.error(err);
        setBackupStatus("Import failed — device storage may be full.", true);
      }
    };
    reader.onerror = () => setBackupStatus("Couldn't read that file.", true);
    reader.readAsText(file);
    e.target.value = "";
  });
}

// ---------- OFFLINE BANNER ----------
function updateOfflineBanner() {
  document.getElementById("offlineBanner").classList.toggle("show", !navigator.onLine);
}
window.addEventListener("online", updateOfflineBanner);
window.addEventListener("offline", updateOfflineBanner);

// ---------- SERVICE WORKER (offline support) ----------
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch((err) => {
      console.warn("Service worker registration failed:", err);
    });
  });
}

// ---------- INIT ----------
let referenceRendered = false;
function renderReferenceIfNeeded() {
  if (referenceRendered) return;
  renderPPEReference();
  renderToolsReference();
  renderOshActReference();
  renderChemicalsReference();
  renderEmaReference();
  renderWeatherReference();
  renderIncidentReference();
  renderBarricadesReference();
  renderPtwReference();
  renderEmergencyReference();
  renderLiftingReference();
  renderTermsReference();
  renderAgencyReference();
  renderIssuesReference();
  referenceRendered = true;
}

renderTaskGrid();
initBackupUI();
updateOfflineBanner();
