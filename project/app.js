const riskContent = {
  safety: {
    kicker: "System safety & limitations",
    title: "A correct-looking answer can still ruin a crop.",
    description:
      "Models trained on broad data may miss crop variety, growth stage, weather, local regulation, or equipment constraints. In food systems, a small error can quickly become biological, physical, and economic harm.",
    watch: "Out-of-distribution conditions · missing confidence bounds · no safe fallback",
  },
  misinformation: {
    kicker: "Misinformation",
    title: "Fluency can disguise a hazardous recommendation.",
    description:
      "A recipe, pesticide plan, allergen answer, or food-safety instruction can sound specific and authoritative while being false. Repetition through consumer and advisory tools can scale the error.",
    watch: "Invented facts · absent source traceability · certainty without evidence",
  },
  security: {
    kicker: "Privacy & security",
    title: "The same data that improves a model can expose a farm.",
    description:
      "Yield, land, worker, supplier, and equipment data can reveal sensitive commercial or personal information. Connected AI also adds software, model, and vendor attack surfaces.",
    watch: "Broad permissions · weak vendor controls · exposed models, sensors, or credentials",
  },
  misuse: {
    kicker: "Malicious actors & misuse",
    title: "Automation can lower the cost of disruption.",
    description:
      "Attackers may use AI for reconnaissance, impersonation, malware, market manipulation, or targeting operational technology. The food system’s tight timing makes disruption especially costly.",
    watch: "Agentic access to control systems · synthetic identities · abnormal high-speed actions",
  },
  interaction: {
    kicker: "Human–AI interaction",
    title: "Trust can grow faster than accuracy.",
    description:
      "People may defer to a confident system, lose situational awareness, or be unable to challenge an opaque recommendation. Interface design determines whether uncertainty triggers care or gets ignored.",
    watch: "Automation bias · unclear handoffs · warnings that do not change the next action",
  },
  equity: {
    kicker: "Discrimination & toxicity",
    title: "Average accuracy can hide who bears the errors.",
    description:
      "Systems trained on industrial farms, dominant languages, or well-documented crops may perform worse for smallholders, Indigenous practices, women farmers, or people seeking food assistance.",
    watch: "Missing subgroups · inaccessible appeals · proxy variables that reproduce exclusion",
  },
  systemic: {
    kicker: "Socioeconomic & environmental",
    title: "Optimization for one actor can shift costs to everyone else.",
    description:
      "AI may concentrate vendor power, displace work, intensify resource use, or synchronize decisions across supply chains. Shared models can also turn one failure into a correlated shock.",
    watch: "Single providers · rebound effects · loss of local knowledge · correlated decisions",
  },
};

const typeMeta = {
  incident: { label: "Reported AI incident", className: "incident" },
  hazard: { label: "AI hazard / test", className: "hazard" },
  indirect: { label: "Indirect / unproven", className: "indirect" },
  precursor: { label: "Digital precursor", className: "precursor" },
};

const riskLabels = {
  safety: "System safety",
  misinformation: "Misinformation",
  security: "Privacy & security",
  misuse: "Malicious use",
  interaction: "Human–AI interaction",
  equity: "Discrimination & toxicity",
  systemic: "Socioeconomic & environmental",
};

const searchInput = document.querySelector("#search-input");
const typeFilter = document.querySelector("#type-filter");
const stageFilter = document.querySelector("#stage-filter");
const riskFilter = document.querySelector("#risk-filter");
const sortSelect = document.querySelector("#sort-select");
const grid = document.querySelector("#incident-grid");
const count = document.querySelector("#results-count");
const emptyState = document.querySelector("#empty-state");
const dialog = document.querySelector("#incident-dialog");
const dialogContent = document.querySelector("#dialog-content");

const defaultRecords = INCIDENTS.filter((item) => item.scope === "include" || item.scope === "review");
document.querySelector("#hero-count").textContent = defaultRecords.length;

function formatDate(value) {
  return new Intl.DateTimeFormat("en", { year: "numeric", month: "short" }).format(
    new Date(`${value}T12:00:00`),
  );
}

function cardTemplate(item) {
  const meta = typeMeta[item.type];
  return `
    <article class="incident-card" data-id="${item.id}">
      <div class="card-topline">
        <span class="evidence-badge ${meta.className}"><i></i>${meta.label}</span>
        <span>${item.id}</span>
      </div>
      <div class="card-meta">
        <span>${formatDate(item.date)}</span><span>${item.location}</span><span>${item.stage}</span>
      </div>
      <h3>${item.title}</h3>
      <p>${item.summary}</p>
      <div class="tag-row">${item.risks.slice(0, 2).map((risk) => `<span>${riskLabels[risk]}</span>`).join("")}</div>
      <div class="card-bottom">
        <span class="severity severity-${item.severity}">${item.severity} severity</span>
        <button type="button" data-open-id="${item.id}" aria-label="Read details for ${item.title}">Read case →</button>
      </div>
    </article>`;
}

function getFilteredItems() {
  const query = searchInput.value.trim().toLowerCase();
  let items = INCIDENTS.filter((item) => {
    const haystack = [
      item.title,
      item.location,
      item.stage,
      item.summary,
      item.system,
      item.lesson,
      ...item.risks.map((risk) => riskLabels[risk]),
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!query || haystack.includes(query)) &&
      (typeFilter.value === "all" ||
        (typeFilter.value === "ai" && (item.scope === "include" || item.scope === "review")) ||
        item.type === typeFilter.value) &&
      (stageFilter.value === "all" || item.stage === stageFilter.value) &&
      (riskFilter.value === "all" || item.risks.includes(riskFilter.value))
    );
  });

  const severityRank = { critical: 3, high: 2, moderate: 1 };
  items.sort((a, b) => {
    if (sortSelect.value === "oldest") return a.date.localeCompare(b.date);
    if (sortSelect.value === "severity") {
      return severityRank[b.severity] - severityRank[a.severity] || b.date.localeCompare(a.date);
    }
    return b.date.localeCompare(a.date);
  });
  return items;
}

function render() {
  const items = getFilteredItems();
  grid.innerHTML = items.map(cardTemplate).join("");
  count.textContent = `Showing ${items.length} of ${INCIDENTS.length} records`;
  emptyState.hidden = items.length !== 0;
  grid.hidden = items.length === 0;
}

function resetFilters() {
  searchInput.value = "";
  typeFilter.value = "ai";
  stageFilter.value = "all";
  riskFilter.value = "all";
  sortSelect.value = "newest";
  render();
}

function openIncident(id) {
  const item = INCIDENTS.find((candidate) => candidate.id === id);
  if (!item) return;
  const meta = typeMeta[item.type];
  dialogContent.innerHTML = `
    <div class="dialog-head">
      <span class="evidence-badge ${meta.className}"><i></i>${meta.label}</span>
      <p>${item.id} · ${formatDate(item.date)}</p>
      <h2 id="dialog-title">${item.title}</h2>
      <div class="card-meta"><span>${item.location}</span><span>${item.stage}</span><span class="severity severity-${item.severity}">${item.severity} severity</span></div>
    </div>
    <div class="dialog-body">
      <section><h3>What happened</h3><p>${item.summary}</p></section>
      <section><h3>Reported impact</h3><p>${item.impact}</p></section>
      <section><h3>Role of AI</h3><p>${item.aiRole}</p></section>
      <section class="lesson-box"><h3>Safety lesson</h3><p>${item.lesson}</p></section>
      <section><h3>Uncertainty note</h3><p>${item.uncertainty}</p></section>
      <section><h3>Mechanism</h3><p>${item.mechanismCode} · ${item.system}</p></section>
      <section><h3>Food-system domain</h3><p>${item.foodDomain}</p></section>
      <div class="tag-row">${item.risks.map((risk) => `<span>${riskLabels[risk]}</span>`).join("")}</div>
      <a class="button button-primary source-button" href="${item.sourceUrl}" target="_blank" rel="noreferrer">Open source: ${item.sourceName} ↗</a>
    </div>`;
  dialog.showModal();
}

[searchInput, typeFilter, stageFilter, riskFilter, sortSelect].forEach((control) => {
  control.addEventListener(control === searchInput ? "input" : "change", render);
});

document.querySelector("#clear-filters").addEventListener("click", resetFilters);
document.querySelector("#empty-clear").addEventListener("click", resetFilters);
grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-open-id]");
  if (button) openIncident(button.dataset.openId);
});

document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.querySelectorAll(".risk-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".risk-tab").forEach((candidate) => {
      candidate.classList.toggle("is-active", candidate === tab);
      candidate.setAttribute("aria-selected", candidate === tab ? "true" : "false");
    });
    const content = riskContent[tab.dataset.risk];
    document.querySelector("#risk-kicker").textContent = content.kicker;
    document.querySelector("#risk-title").textContent = content.title;
    document.querySelector("#risk-description").textContent = content.description;
    document.querySelector("#risk-watch").textContent = content.watch;
    document.querySelector("#view-risk-evidence").dataset.risk = tab.dataset.risk;
  });
});

document.querySelector("#view-risk-evidence").addEventListener("click", (event) => {
  riskFilter.value = event.currentTarget.dataset.risk || "safety";
  render();
  document.querySelector("#incidents").scrollIntoView({ behavior: "smooth" });
});

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector("#site-nav");
menuButton.addEventListener("click", () => {
  const expanded = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!expanded));
  nav.classList.toggle("is-open", !expanded);
});
nav.addEventListener("click", () => {
  nav.classList.remove("is-open");
  menuButton.setAttribute("aria-expanded", "false");
});

render();
