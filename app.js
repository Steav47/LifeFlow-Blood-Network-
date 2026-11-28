const DONORS_KEY = "lifeflow_donors_v2";
const REQUESTS_KEY = "lifeflow_requests_v2";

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

function cleanPhone(rawPhone) {
  return String(rawPhone || "").replace(/\D/g, "");
}

function isValidPhone(rawPhone) {
  const digits = cleanPhone(rawPhone);
  return /^[6-9]\d{9}$/.test(digits);
}

function handleCallClick(event, rawPhone, msgId) {
  const digits = cleanPhone(rawPhone);
  const msgEl = msgId ? document.getElementById(msgId) : null;

  if (!/^[6-9]\d{9}$/.test(digits)) {
    event.preventDefault();
    if (msgEl) {
      msgEl.textContent = "Invalid or unverified contact number. Call blocked for safety.";
    } else {
      alert("Invalid or unverified contact number. Call blocked for safety.");
    }
    return false;
  }

  if (msgEl) {
    msgEl.textContent = `Dialing verified contact: +91 ${digits}`;
  }
  return true;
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
  const timeVal = new Date(deadlineStr).getTime();
  if (Number.isNaN(timeVal)) return "Active";
  const diff = timeVal - Date.now();
  if (diff <= 0) return "Expired";
  const totalMins = Math.floor(diff / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hrs}h ${mins}m left`;
}

function whatsappLink(req) {
  const digits = cleanPhone(req.phone);
  const contactText = digits ? `+91 ${digits}` : "Not provided";
  const text = `VERIFIED BLOOD NEED (${req.bloodGroup} - ${req.component}) for ${req.patientName} at ${req.hospital} (${req.pincode}). Contact: ${contactText}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function renderRequestCard(req, isAdmin) {
  const div = document.createElement("div");
  div.className = "item-card";

  const groupText = req.bloodGroup || "Blood";
  const compText = req.component || "Whole Blood";
  const nameText = req.patientName || "Patient";
  const hospitalText = req.hospital || "Hospital";
  const pinText = req.pincode || "";
  const digits = cleanPhone(req.phone);
  const phoneDisplay = digits ? `+91 ${digits}` : "Not available";
  const statusText = req.status || "verified";
  const callHref = digits ? `tel:+91${digits}` : "#";
  const callWarnId = `call-warn-${req.id}-${isAdmin ? "admin" : "pub"}`;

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
    <div>
      <span class="badge">${groupText} - ${compText}</span>
      ${statusText === "verified" ? `<span class="verified-tag">Verified</span>` : ""}
    </div>
    <h3>${nameText}</h3>
    <p><strong>Hospital:</strong> ${hospitalText}${pinText ? ` (${pinText})` : ""}</p>
    <p><strong>Contact:</strong> ${phoneDisplay}</p>
    <p><strong>Status:</strong> ${statusText}</p>
    ${req.notes ? `<p><strong>Note:</strong> ${req.notes}</p>` : ""}
    <div class="timer-box">Time Left: ${formatCountdown(req.deadline)}</div>
    <div class="action-row">
      <a class="btn btn-sm" href="${callHref}" onclick="return handleCallClick(event, '${digits}', '${callWarnId}')">Call Now</a>
      <a class="btn btn-sm btn-light-border" target="_blank" href="${whatsappLink(req)}">WhatsApp</a>
    </div>
    <p id="${callWarnId}" class="warn-text"></p>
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
      const digits = cleanPhone(d.phone);
      const callHref = digits ? `tel:+91${digits}` : "#";
      const warnId = `donor-call-warn-${d.id}`;

      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <span class="badge">${d.bloodGroup}</span>
        <h3>${d.name}</h3>
        <p><strong>Pincode:</strong> ${d.pincode}</p>
        <p><strong>Components:</strong> ${d.components.join(", ")}</p>
        <p><strong>Eligibility:</strong> ${ok ? "Eligible" : `Resting (${ago} days since last donation)`}</p>
        <p><strong>Phone:</strong> ${digits ? `+91 ${digits}` : "Not available"}</p>
        <div class="action-row">
          <a class="btn btn-sm" href="${callHref}" onclick="return handleCallClick(event, '${digits}', '${warnId}')">Call Donor</a>
        </div>
        <p id="${warnId}" class="warn-text"></p>
      `;
      resultsEl.appendChild(card);
    });
  }

  const emerBox = document.getElementById("search-emergencies");
  if (emerBox) {
    const verified = getRequests().filter((r) => r.status === "verified");
    emerBox.innerHTML = "";
    if (verified.length === 0) {
      emerBox.innerHTML = "<p>No verified emergency requests right now.</p>";
    } else {
      verified.forEach((req) => emerBox.appendChild(renderRequestCard(req, false)));
    }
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
    const rawPhone = document.getElementById("donor-phone").value.trim();
    const msgEl = document.getElementById("donor-msg");

    if (!isValidPhone(rawPhone)) {
      msgEl.style.color = "rgb(155, 32, 32)";
      msgEl.textContent = "Please enter a valid 10-digit mobile number starting with 6-9.";
      return;
    }

    const checkedComps = Array.from(document.querySelectorAll('input[name="component"]:checked')).map(
      (el) => el.value
    );
    const comps = checkedComps.length > 0 ? checkedComps : ["Whole Blood"];
    const lastDateVal = document.getElementById("last-donation").value;

    const newDonor = {
      id: Date.now(),
      name: document.getElementById("donor-name").value.trim(),
      phone: cleanPhone(rawPhone),
      bloodGroup: document.getElementById("donor-group").value,
      pincode: document.getElementById("donor-pincode").value.trim(),
      components: comps,
      lastDonation: lastDateVal ? new Date(lastDateVal).toISOString() : hoursAgoIso(24 * 120)
    };

    const list = getDonors();
    list.push(newDonor);
    saveDonors(list);

    msgEl.style.color = "rgb(22, 110, 52)";
    msgEl.textContent = "Donor registered successfully with verified contact number.";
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
      const rawPhone = document.getElementById("contact-phone").value.trim();
      const msgEl = document.getElementById("request-msg");

      if (!isValidPhone(rawPhone)) {
        msgEl.style.color = "rgb(155, 32, 32)";
        msgEl.textContent = "Please enter a valid 10-digit contact number starting with 6-9.";
        return;
      }

      const hrs = Number(document.getElementById("urgency-hours").value || 12);

      const newReq = {
        id: Date.now(),
        patientName: document.getElementById("patient-name").value.trim(),
        bloodGroup: document.getElementById("req-group").value,
        component: document.getElementById("req-component").value,
        hospital: document.getElementById("hospital-name").value.trim(),
        pincode: document.getElementById("req-pincode").value.trim(),
        phone: cleanPhone(rawPhone),
        notes: document.getElementById("req-notes").value.trim(),
        status: "pending",
        deadline: hoursFromNowIso(hrs)
      };

      const all = getRequests();
      all.push(newReq);
      saveRequests(all);

      msgEl.style.color = "rgb(22, 110, 52)";
      msgEl.textContent =
        "Request submitted with valid phone check. It will appear publicly after Admin verification.";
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
      const digits = cleanPhone(d.phone);
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <span class="badge">${d.bloodGroup}</span>
        <h3>${d.name}</h3>
        <p><strong>Phone:</strong> ${digits ? `+91 ${digits}` : "Not available"}</p>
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
