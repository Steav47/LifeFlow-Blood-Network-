const SEED_DONORS = [
  {
    id: 1,
    name: "Rohan Verma",
    phone: "9826011122",
    blood_group: "O+",
    pincode: "462001",
    city: "Bhopal",
    last_donation_date: "2026-05-10",
    components: ["Whole Blood", "Platelets", "Plasma"],
    life_score: 100,
    available: 1
  },
  {
    id: 2,
    name: "Ananya Sharma",
    phone: "9826033344",
    blood_group: "O-",
    pincode: "462003",
    city: "Bhopal",
    last_donation_date: "2026-06-01",
    components: ["Whole Blood", "Platelets"],
    life_score: 100,
    available: 1
  },
  {
    id: 3,
    name: "Vikram Patel",
    phone: "9826055566",
    blood_group: "A+",
    pincode: "462001",
    city: "Bhopal",
    last_donation_date: "2026-04-15",
    components: ["Whole Blood", "Plasma"],
    life_score: 100,
    available: 1
  },
  {
    id: 4,
    name: "Priya Nair",
    phone: "9826077788",
    blood_group: "B+",
    pincode: "462016",
    city: "Bhopal",
    last_donation_date: "2026-10-15",
    components: ["Whole Blood", "Platelets"],
    life_score: 100,
    available: 1
  },
  {
    id: 5,
    name: "Siddharth Joshi",
    phone: "9826099900",
    blood_group: "AB+",
    pincode: "462026",
    city: "Bhopal",
    last_donation_date: "2026-03-20",
    components: ["Plasma", "Platelets"],
    life_score: 100,
    available: 1
  }
];

const SEED_REQUESTS = [
  {
    id: 1,
    patient_name: "Aarav Malhotra",
    phone: "9893012345",
    blood_group_needed: "O+",
    component_needed: "Platelets",
    hospital_name: "AIIMS Bhopal",
    pincode: "462020",
    urgency_hours: 12,
    prescription_image: "",
    status: "verified",
    created_at: new Date().toISOString()
  },
  {
    id: 2,
    patient_name: "Meera Deshmukh",
    phone: "9893067890",
    blood_group_needed: "O-",
    component_needed: "Whole Blood",
    hospital_name: "Hamidia Hospital",
    pincode: "462001",
    urgency_hours: 24,
    prescription_image: "",
    status: "pending",
    created_at: new Date().toISOString()
  }
];

const STORAGE_KEYS = {
  donors: "lifeflow_donors_v1",
  requests: "lifeflow_requests_v1"
};

function getLocalDonors() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.donors);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.donors, JSON.stringify(SEED_DONORS));
      return [...SEED_DONORS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : [...SEED_DONORS];
  } catch {
    return [...SEED_DONORS];
  }
}

function saveLocalDonors(list) {
  try {
    localStorage.setItem(STORAGE_KEYS.donors, JSON.stringify(list));
  } catch {}
}

function getLocalRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.requests);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.requests, JSON.stringify(SEED_REQUESTS));
      return [...SEED_REQUESTS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : [...SEED_REQUESTS];
  } catch {
    return [...SEED_REQUESTS];
  }
}

function saveLocalRequests(list) {
  try {
    localStorage.setItem(STORAGE_KEYS.requests, JSON.stringify(list));
  } catch {}
}

function normalizeComponents(comp) {
  if (Array.isArray(comp)) return comp.map((c) => String(c).trim()).filter(Boolean);
  if (typeof comp === "string") {
    try {
      const p = JSON.parse(comp);
      if (Array.isArray(p)) return p.map((c) => String(c).trim()).filter(Boolean);
    } catch {}
    return comp
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
  }
  return ["Whole Blood"];
}

function daysSince(dateStr) {
  if (!dateStr) return 999;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 999;
  const now = new Date();
  const diffMs = now.setHours(0, 0, 0, 0) - d.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function isDonorEligible(donor) {
  const isAvail = Number(donor.available ?? 1) === 1;
  const days = daysSince(donor.last_donation_date);
  return isAvail && days >= 90;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function fetchDonorsSafe() {
  try {
    const res = await fetch("/api/donors");
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data) ? data : Array.isArray(data.donors) ? data.donors : null;
      if (list && list.length > 0) {
        saveLocalDonors(list);
        return list;
      }
    }
  } catch {}
  return getLocalDonors();
}

async function fetchRequestsSafe() {
  try {
    const res = await fetch("/api/requests");
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data) ? data : Array.isArray(data.requests) ? data.requests : null;
      if (list && list.length > 0) {
        saveLocalRequests(list);
        return list;
      }
    }
  } catch {}
  return getLocalRequests();
}

/* ---------------- HOME PAGE STATS ---------------- */
async function initHomePage() {
  const donors = await fetchDonorsSafe();
  const requests = await fetchRequestsSafe();

  const totalEl = document.getElementById("stat-total-donors");
  const eligEl = document.getElementById("stat-eligible-donors");
  const emergEl = document.getElementById("stat-active-emergencies");

  const eligibleCount = donors.filter(isDonorEligible).length;
  const verifiedCount = requests.filter((r) => (r.status || "").toLowerCase() === "verified").length;

  if (totalEl) totalEl.textContent = String(donors.length);
  if (eligEl) eligEl.textContent = String(eligibleCount);
  if (emergEl) emergEl.textContent = String(verifiedCount);
}

/* ---------------- SEARCH & VERIFIED ALERTS PAGE ---------------- */
let countdownInterval = null;

function formatRemainingTime(createdAt, urgencyHours) {
  const hours = Number(urgencyHours || 12);
  const start = createdAt ? new Date(createdAt).getTime() : Date.now();
  const target = (Number.isNaN(start) ? Date.now() : start) + hours * 3600 * 1000;
  const diff = target - Date.now();

  if (diff <= 0) return "Urgent Window Elapsed — Immediate Action Needed";

  const totalSec = Math.floor(diff / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s remaining`;
}

function renderDonors(donors, includeIneligible) {
  const container = document.getElementById("donor-results");
  if (!container) return;

  const filtered = donors.filter((d) => includeIneligible || isDonorEligible(d));

  if (!filtered.length) {
    container.innerHTML = `
      <div class="item-card">
        <h3>No Matching Donors Found</h3>
        <p>Try selecting <strong>All Groups</strong>, clearing the pincode, or checking <em>Show resting (&lt;90 days) donors</em>.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((d) => {
      const days = daysSince(d.last_donation_date);
      const eligible = isDonorEligible(d);
      const comps = normalizeComponents(d.components);
      const statusBadge = eligible
        ? `<span class="badge badge-eligible">Eligible (90+ Days)</span>`
        : `<span class="badge badge-ineligible">Resting (${days}d / 90d)</span>`;

      return `
        <article class="item-card ${eligible ? "" : "resting-card"}">
          <div class="item-top">
            <h3>${escapeHtml(d.name)}</h3>
            <span class="badge badge-blood">${escapeHtml(d.blood_group)}</span>
          </div>
          <p>${statusBadge} <span class="badge badge-score">Life Score: ${escapeHtml(d.life_score ?? 100)}</span></p>
          <p><strong>Components:</strong> ${escapeHtml(comps.join(", "))}</p>
          <p><strong>Location:</strong> ${escapeHtml(d.city || "Bhopal")} • Pincode: ${escapeHtml(d.pincode || "N/A")}</p>
          <p><strong>Last Donation:</strong> ${escapeHtml(d.last_donation_date || "N/A")} (${days} days ago)</p>
          <p><strong>Phone:</strong> ${escapeHtml(d.phone || "N/A")}</p>
          <div class="card-actions">
            <a class="btn btn-sm btn-primary" href="tel:${escapeHtml(d.phone || "")}">Call Donor</a>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderVerifiedRequests(requests) {
  const container = document.getElementById("verified-requests-list");
  if (!container) return;

  const verified = requests.filter((r) => (r.status || "").toLowerCase() === "verified");

  if (!verified.length) {
    container.innerHTML = `
      <div class="item-card">
        <h3>No Active Verified Emergencies</h3>
        <p>Approved emergency requests from the Admin panel will appear here with live timers.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = verified
    .map((r) => {
      const text = encodeURIComponent(
        `URGENT BLOOD ALERT (${r.blood_group_needed} - ${r.component_needed})\nPatient: ${r.patient_name}\nHospital: ${r.hospital_name} (${r.pincode})\nContact: ${r.phone}`
      );
      return `
        <article class="item-card">
          <div class="item-top">
            <h3>${escapeHtml(r.patient_name)}</h3>
            <span class="badge badge-blood">${escapeHtml(r.blood_group_needed)} • ${escapeHtml(r.component_needed || "Whole Blood")}</span>
          </div>
          <p><span class="badge badge-verified">Admin Verified</span></p>
          <p><strong>Hospital:</strong> ${escapeHtml(r.hospital_name)} (${escapeHtml(r.pincode || "")})</p>
          <p><strong>Contact:</strong> ${escapeHtml(r.phone)}</p>
          <div class="timer-box" data-created="${escapeHtml(r.created_at || "")}" data-hours="${escapeHtml(r.urgency_hours || 12)}">
            ${formatRemainingTime(r.created_at, r.urgency_hours)}
          </div>
          <div class="card-actions">
            <a class="btn btn-sm btn-whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text=${text}">Share on WhatsApp</a>
          </div>
        </article>
      `;
    })
    .join("");

  if (countdownInterval) clearInterval(countdownInterval);
  countdownInterval = setInterval(() => {
    document.querySelectorAll("#verified-requests-list .timer-box").forEach((box) => {
      box.textContent = formatRemainingTime(box.dataset.created, box.dataset.hours);
    });
  }, 1000);
}

async function runDonorSearch() {
  const bloodVal = (document.getElementById("search-blood")?.value || "ALL").trim();
  const compVal = (document.getElementById("search-component")?.value || "ALL").trim();
  const pinVal = (document.getElementById("search-pincode")?.value || "").trim();
  const includeIneligible = Boolean(document.getElementById("include-ineligible")?.checked);

  let donors = await fetchDonorsSafe();

  if (bloodVal && bloodVal !== "ALL") {
    donors = donors.filter((d) => String(d.blood_group).toUpperCase() === bloodVal.toUpperCase());
  }
  if (compVal && compVal !== "ALL") {
    donors = donors.filter((d) =>
      normalizeComponents(d.components).some((c) => c.toLowerCase() === compVal.toLowerCase())
    );
  }
  if (pinVal) {
    donors = donors.filter((d) => String(d.pincode || "").toLowerCase().includes(pinVal.toLowerCase()));
  }

  renderDonors(donors, includeIneligible);
}

async function initSearchPage() {
  const form = document.getElementById("search-form");
  const resetBtn = document.getElementById("reset-search-btn");
  const includeCb = document.getElementById("include-ineligible");
  const refreshReqBtn = document.getElementById("refresh-requests-btn");

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    runDonorSearch();
  });

  document.getElementById("search-blood")?.addEventListener("change", runDonorSearch);
  document.getElementById("search-component")?.addEventListener("change", runDonorSearch);
  includeCb?.addEventListener("change", runDonorSearch);

  resetBtn?.addEventListener("click", () => {
    if (document.getElementById("search-blood")) document.getElementById("search-blood").value = "ALL";
    if (document.getElementById("search-component")) document.getElementById("search-component").value = "ALL";
    if (document.getElementById("search-pincode")) document.getElementById("search-pincode").value = "";
    if (includeCb) includeCb.checked = false;
    runDonorSearch();
  });

  refreshReqBtn?.addEventListener("click", async () => {
    const reqs = await fetchRequestsSafe();
    renderVerifiedRequests(reqs);
  });

  await runDonorSearch();
  const reqs = await fetchRequestsSafe();
  renderVerifiedRequests(reqs);
}

/* ---------------- DONOR REGISTER PAGE ---------------- */
function initRegisterPage() {
  const form = document.getElementById("register-form");
  const msgEl = document.getElementById("register-status");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const components = Array.from(form.querySelectorAll('input[name="components"]:checked')).map(
      (cb) => cb.value
    );
    if (!components.length) components.push("Whole Blood");

    const payload = {
      name: String(fd.get("name") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      blood_group: String(fd.get("blood_group") || "O+").trim(),
      pincode: String(fd.get("pincode") || "").trim(),
      city: String(fd.get("city") || "Bhopal").trim(),
      last_donation_date: String(fd.get("last_donation_date") || "").trim(),
      components,
      life_score: 100,
      available: 1
    };

    let savedViaApi = false;
    try {
      const res = await fetch("/api/donors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) savedViaApi = true;
    } catch {}

    const list = getLocalDonors();
    list.unshift({
      ...payload,
      id: Date.now()
    });
    saveLocalDonors(list);

    if (msgEl) {
      msgEl.style.color = "#15803d";
      msgEl.textContent = savedViaApi
        ? "Donor registered successfully in database & live list!"
        : "Donor registered and saved to local registry!";
    }
    form.reset();
  });
}

/* ---------------- EMERGENCY REQUEST PAGE ---------------- */
function initRequestPage() {
  const form = document.getElementById("request-form");
  const msgEl = document.getElementById("request-status");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const fileInput = form.querySelector('input[type="file"]');
    const fileName = fileInput?.files?.[0]?.name || "";

    let submittedViaApi = false;
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        body: fd
      });
      if (res.ok) submittedViaApi = true;
    } catch {}

    const reqs = getLocalRequests();
    reqs.unshift({
      id: Date.now(),
      patient_name: String(fd.get("patient_name") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      blood_group_needed: String(fd.get("blood_group_needed") || "O+").trim(),
      component_needed: String(fd.get("component_needed") || "Whole Blood").trim(),
      hospital_name: String(fd.get("hospital_name") || "").trim(),
      pincode: String(fd.get("pincode") || "").trim(),
      urgency_hours: Number(fd.get("urgency_hours") || 12),
      prescription_image: fileName ? `/uploads/${fileName}` : "",
      status: "pending",
      created_at: new Date().toISOString()
    });
    saveLocalRequests(reqs);

    if (msgEl) {
      msgEl.style.color = "#0369a1";
      msgEl.textContent = submittedViaApi
        ? "Emergency request submitted! Awaiting Admin verification."
        : "Emergency request saved as Pending for Admin verification.";
    }
    form.reset();
  });
}

/* ---------------- ADMIN VERIFY PAGE ---------------- */
async function initAdminPage() {
  const listEl = document.getElementById("admin-requests-list");
  const filterSel = document.getElementById("admin-filter-status");
  const refreshBtn = document.getElementById("admin-refresh-btn");
  if (!listEl) return;

  async function renderAdmin() {
    const statusFilter = (filterSel?.value || "ALL").toLowerCase();
    let reqs = await fetchRequestsSafe();

    if (statusFilter !== "all") {
      reqs = reqs.filter((r) => String(r.status || "pending").toLowerCase() === statusFilter);
    }

    if (!reqs.length) {
      listEl.innerHTML = `<div class="item-card"><p>No requests in this filter.</p></div>`;
      return;
    }

    listEl.innerHTML = reqs
      .map((r) => {
        const st = String(r.status || "pending").toLowerCase();
        const badgeClass =
          st === "verified" ? "badge-verified" : st === "rejected" ? "badge-rejected" : "badge-pending";

        return `
          <article class="item-card">
            <div class="item-top">
              <h3>${escapeHtml(r.patient_name)}</h3>
              <span class="badge badge-blood">${escapeHtml(r.blood_group_needed)} • ${escapeHtml(r.component_needed || "Whole Blood")}</span>
            </div>
            <p><span class="badge ${badgeClass}">${escapeHtml(st.toUpperCase())}</span></p>
            <p><strong>Hospital:</strong> ${escapeHtml(r.hospital_name)} (${escapeHtml(r.pincode || "")})</p>
            <p><strong>Phone:</strong> ${escapeHtml(r.phone)} | <strong>Urgency:</strong> ${escapeHtml(r.urgency_hours || 12)}h</p>
            ${r.prescription_image ? `<p><strong>Prescription:</strong> ${escapeHtml(r.prescription_image)}</p>` : ""}
            <div class="card-actions">
              <button type="button" class="btn btn-sm btn-success" data-action="verified" data-id="${r.id}">Approve</button>
              <button type="button" class="btn btn-sm btn-danger-soft" data-action="rejected" data-id="${r.id}">Reject</button>
            </div>
          </article>
        `;
      })
      .join("");

    listEl.querySelectorAll("button[data-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.id);
        const nextStatus = btn.dataset.action;

        try {
          await fetch(`/api/requests/${id}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: nextStatus })
          });
        } catch {}

        const allReqs = getLocalRequests().map((item) =>
          Number(item.id) === id ? { ...item, status: nextStatus } : item
        );
        saveLocalRequests(allReqs);
        renderAdmin();
      });
    });
  }

  filterSel?.addEventListener("change", renderAdmin);
  refreshBtn?.addEventListener("click", renderAdmin);
  await renderAdmin();
}

/* ---------------- PAGE ROUTER ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page || "";
  if (page === "home") initHomePage();
  if (page === "search") initSearchPage();
  if (page === "register") initRegisterPage();
  if (page === "request") initRequestPage();
  if (page === "admin") initAdminPage();
});