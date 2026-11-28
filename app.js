const DONORS_KEY = "lifeflow_donors_v1";
const REQUESTS_KEY = "lifeflow_requests_v1";

function hoursAgoIso(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function hoursFromNowIso(hours) {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

const sampleDonors = [
  {
    id: 1,
    name: "Aarav Sharma",
    phone: "9826011122",
    bloodGroup: "O+",
    pincode: "452001",
    components: ["Whole Blood", "Platelets"],
    lastDonation: hoursAgoIso(24 * 120)
  },
  {
    id: 2,
    name: "Priya Verma",
    phone: "9826033344",
    bloodGroup: "A+",
    pincode: "452002",
    components: ["Whole Blood", "Plasma"],
    lastDonation: hoursAgoIso(24 * 35)
  },
  {
    id: 3,
    name: "Rohan Patel",
    phone: "9826055566",
    bloodGroup: "B+",
    pincode: "452001",
    components: ["Whole Blood", "Platelets", "Plasma"],
    lastDonation: hoursAgoIso(24 * 150)
  }
];

const sampleRequests = [
  {
    id: 101,
    patientName: "Suresh Nair",
    bloodGroup: "O+",
    component: "Platelets",
    hospital: "MY Hospital, Indore",
    pincode: "452001",
    phone: "9826077788",
    notes: "Dengue platelet requirement in ICU",
    status: "verified",
    deadline: hoursFromNowIso(8)
  },
  {
    id: 102,
    patientName: "Neha Joshi",
    bloodGroup: "B+",
    component: "Whole Blood",
    hospital: "CHL Hospital, Indore",
    pincode: "452002",
    phone: "9826099900",
    notes: "Surgery scheduled today",
    status: "pending",
    deadline: hoursFromNowIso(12)
  }
];

function getDonors() {
  const saved = localStorage.getItem(DONORS_KEY);
  if (!saved) {
    localStorage.setItem(DONORS_KEY, JSON.stringify(sampleDonors));
    return [...sampleDonors];
  }
  return JSON.parse(saved);
}

function saveDonors(list) {
  localStorage.setItem(DONORS_KEY, JSON.stringify(list));
}

function getRequests() {
  const saved = localStorage.getItem(REQUESTS_KEY);
  if (!saved) {
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(sampleRequests));
    return [...sampleRequests];
  }
  return JSON.parse(saved);
}

function saveRequests(list) {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(list));
}

function daysSince(dateStr) {
  if (!dateStr) return 999;
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function isEligible(donor) {
  return daysSince(donor.lastDonation) >= 90;
}

function formatCountdown(deadlineStr) {
  const diff = new Date(deadlineStr).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const totalMins = Math.floor(diff / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hrs}h ${mins}m left`;
}

function whatsappLink(req) {
  const text = `URGENT BLOOD NEED: ${req.bloodGroup} (${req.component}) for ${req.patientName} at ${req.hospital} (${req.pincode}). Contact: ${req.phone}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function renderRequestCard(req, isAdmin) {
  const div = document.createElement("div");
  div.className = "item-card";

  let adminButtons = "";
  if (isAdmin) {
    adminButtons = `
      <div class="action-row">
        <button type="button" class="btn btn-sm" onclick="updateRequestStatus(${req.id}, 'verified')">Verify</button>
        <button type="button" class="btn btn-sm btn-outline-dark" onclick="updateRequestStatus(${req.id}, 'rejected')">Reject</button>
        <button type="button" class="btn btn-sm btn-outline-dark" onclick="deleteRequest(${req.id})">Delete</button>
      </div>
    `;
  }

  div.innerHTML = `
    <span class="badge">${req.bloodGroup} - ${req.component}</span>
    <h3>${req.patientName}</h3>
    <p><strong>Hospital:</strong> ${req.hospital} (${req.pincode})</p>
    <p><strong>Contact:</strong> ${req.phone}</p>
    <p><strong>Status:</strong> ${req.status}</p>
    ${req.notes ? `<p><strong>Note:</strong> ${req.notes}</p>` : ""}
    <div class="timer-box">Time Left: ${formatCountdown(req.deadline)}</div>
    <div class="action-row">
      <a class="btn btn-sm" href="tel:${req.phone}">Call</a>
      <a class="btn btn-sm btn-light-border" target="_blank" href="${whatsappLink(req)}">WhatsApp</a>
    </div>
    ${adminButtons}
  `;
  return div;
}

function updateRequestStatus(id, status) {
  const list = getRequests().map((r) => (r.id === id ? { ...r, status } : r));
  saveRequests(list);
  renderAdminPage();
}

function deleteRequest(id) {
  const list = getRequests().filter((r) => r.id !== id);
  saveRequests(list);
  renderAdminPage();
}

function deleteDonor(id) {
  const list = getDonors().filter((d) => d.id !== id);
  saveDonors(list);
  renderAdminPage();
}

function initHomePage() {
  const totalEl = document.getElementById("stat-total-donors");
  if (!totalEl) return;

  const donors = getDonors();
  const requests = getRequests();
  const eligibleCount = donors.filter(isEligible).length;
  const verifiedList = requests.filter((r) => r.status === "verified");
  const pendingCount = requests.filter((r) => r.status === "pending").length;

  totalEl.textContent = donors.length;
  document.getElementById("stat-eligible-donors").textContent = eligibleCount;
  document.getElementById("stat-verified-requests").textContent = verifiedList.length;
  document.getElementById("stat-pending-requests").textContent = pendingCount;

  const box = document.getElementById("home-emergencies");
  box.innerHTML = "";
  if (verifiedList.length === 0) {
    box.innerHTML = "<p>No verified emergency requests right now.</p>";
    return;
  }
  verifiedList.forEach((req) => box.appendChild(renderRequestCard(req, false)));
}

function initSearchPage() {
  const btn = document.getElementById("search-btn");
  const resultsEl = document.getElementById("donor-results");
  if (!btn || !resultsEl) return;

  function runSearch() {
    const group = document.getElementById("search-group").value;
    const comp = document.getElementById("search-component").value;
    const pin = document.getElementById("search-pincode").value.trim();
    const showResting = document.getElementById("show-resting").checked;

    const list = getDonors().filter((d) => {
      const ok = isEligible(d);
      if (!showResting && !ok) return false;
      if (group && d.bloodGroup !== group) return false;
      if (comp && !d.components.includes(comp)) return false;
      if (pin && !d.pincode.includes(pin)) return false;
      return true;
    });

    resultsEl.innerHTML = "";
    if (list.length === 0) {
      resultsEl.innerHTML = "<p>No matching donors found.</p>";
      return;
    }

    list.forEach((d) => {
      const ok = isEligible(d);
      const ago = daysSince(d.lastDonation);
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <span class="badge">${d.bloodGroup}</span>
        <h3>${d.name}</h3>
        <p><strong>Pincode:</strong> ${d.pincode}</p>
        <p><strong>Components:</strong> ${d.components.join(", ")}</p>
        <p><strong>Eligibility:</strong> ${ok ? "Eligible" : `Resting (${ago} days since last donation)`}</p>
        <p><strong>Phone:</strong> ${d.phone}</p>
        <a class="btn btn-sm" href="tel:${d.phone}">Call Donor</a>
      `;
      resultsEl.appendChild(card);
    });
  }

  btn.addEventListener("click", runSearch);
  document.getElementById("show-resting").addEventListener("change", runSearch);
  runSearch();
}

function initRegisterPage() {
  const form = document.getElementById("donor-form");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const checkedComps = Array.from(document.querySelectorAll('input[name="component"]:checked')).map(
      (el) => el.value
    );
    const comps = checkedComps.length > 0 ? checkedComps : ["Whole Blood"];
    const lastDateVal = document.getElementById("last-donation").value;

    const newDonor = {
      id: Date.now(),
      name: document.getElementById("donor-name").value.trim(),
      phone: document.getElementById("donor-phone").value.trim(),
      bloodGroup: document.getElementById("donor-group").value,
      pincode: document.getElementById("donor-pincode").value.trim(),
      components: comps,
      lastDonation: lastDateVal ? new Date(lastDateVal).toISOString() : hoursAgoIso(24 * 120)
    };

    const list = getDonors();
    list.push(newDonor);
    saveDonors(list);

    document.getElementById("donor-msg").textContent = "Donor registered successfully.";
    form.reset();
  });
}

function initRequestPage() {
  const form = document.getElementById("emergency-form");
  const listEl = document.getElementById("verified-requests-list");
  if (!listEl) return;

  function renderVerified() {
    const verified = getRequests().filter((r) => r.status === "verified");
    listEl.innerHTML = "";
    if (verified.length === 0) {
      listEl.innerHTML = "<p>No verified emergency requests available.</p>";
      return;
    }
    verified.forEach((r) => listEl.appendChild(renderRequestCard(r, false)));
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const hrs = Number(document.getElementById("urgency-hours").value || 12);

      const newReq = {
        id: Date.now(),
        patientName: document.getElementById("patient-name").value.trim(),
        bloodGroup: document.getElementById("req-group").value,
        component: document.getElementById("req-component").value,
        hospital: document.getElementById("hospital-name").value.trim(),
        pincode: document.getElementById("req-pincode").value.trim(),
        phone: document.getElementById("contact-phone").value.trim(),
        notes: document.getElementById("req-notes").value.trim(),
        status: "pending",
        deadline: hoursFromNowIso(hrs)
      };

      const all = getRequests();
      all.push(newReq);
      saveRequests(all);

      document.getElementById("request-msg").textContent =
        "Request submitted. It will show on the public feed once verified in Admin.";
      form.reset();
      renderVerified();
    });
  }

  renderVerified();
}

function renderAdminPage() {
  const reqBox = document.getElementById("admin-requests-list");
  const donorBox = document.getElementById("admin-donors-list");
  if (!reqBox || !donorBox) return;

  const requests = getRequests();
  reqBox.innerHTML = "";
  if (requests.length === 0) {
    reqBox.innerHTML = "<p>No requests found.</p>";
  } else {
    requests.forEach((r) => reqBox.appendChild(renderRequestCard(r, true)));
  }

  const donors = getDonors();
  donorBox.innerHTML = "";
  if (donors.length === 0) {
    donorBox.innerHTML = "<p>No donors found.</p>";
  } else {
    donors.forEach((d) => {
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <span class="badge">${d.bloodGroup}</span>
        <h3>${d.name}</h3>
        <p><strong>Phone:</strong> ${d.phone}</p>
        <p><strong>Pincode:</strong> ${d.pincode}</p>
        <p><strong>Status:</strong> ${isEligible(d) ? "Eligible" : "Resting"}</p>
        <button type="button" class="btn btn-sm btn-outline-dark" onclick="deleteDonor(${d.id})">Remove</button>
      `;
      donorBox.appendChild(card);
    });
  }
}

document.addEventListener("DOMContentLoaded", function () {
  initHomePage();
  initSearchPage();
  initRegisterPage();
  initRequestPage();
  renderAdminPage();
});
