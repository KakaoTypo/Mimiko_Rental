/* Mimiko Camera Rental System - Customer Portal Controller */
(function () {
  const {
    getState,
    saveState,
    resetDemoData,
    getCurrentCustomer,
    formatMoney,
    calcDays,
    showToast,
    escapeHtml
  } = window.MimikoStore;

  let activeTab = "browse";
  let pendingBookingCameraId = null;
  let activeDetailCameraId = null;

  function openModal(id) {
    document.getElementById(id).classList.add("open");
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove("open");
  }

  function renderNavbar() {
    const state = getState();
    const user = getCurrentCustomer(state);
    const badge = document.getElementById("session-badge");
    const btnLogin = document.getElementById("btn-open-login");
    const btnRegister = document.getElementById("btn-open-register");
    const btnLogout = document.getElementById("btn-logout");

    if (user) {
      badge.innerHTML = `<span class="dot online"></span> Customer: ${escapeHtml(user.fullName)}`;
      btnLogin.classList.add("hidden");
      btnRegister.classList.add("hidden");
      btnLogout.classList.remove("hidden");
    } else {
      badge.innerHTML = `<span class="dot"></span> Guest Session`;
      btnLogin.classList.remove("hidden");
      btnRegister.classList.remove("hidden");
      btnLogout.classList.add("hidden");
    }

    const count = user ? state.rentals.filter((r) => r.customerId === user.id).length : 0;
    document.getElementById("my-rentals-count").textContent = count;
  }

  function populateBrandFilter() {
    const state = getState();
    const select = document.getElementById("filter-brand");
    const current = select.value;
    const brands = [...new Set(state.cameras.map((c) => c.brand))].sort();
    select.innerHTML = `<option value="ALL">All Brands</option>` +
      brands.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join("");
    if (brands.includes(current)) select.value = current;
  }

  function getAvgRating(camera) {
    if (!camera.reviews || camera.reviews.length === 0) return null;
    const sum = camera.reviews.reduce((acc, r) => acc + Number(r.rating), 0);
    return (sum / camera.reviews.length).toFixed(1);
  }

  function renderCameras() {
    const state = getState();
    const q = document.getElementById("filter-search").value.trim().toLowerCase();
    const cat = document.getElementById("filter-category").value;
    const brand = document.getElementById("filter-brand").value;
    const avail = document.getElementById("filter-availability").value;
    const maxPrice = parseFloat(document.getElementById("filter-max-price").value);

    const filtered = state.cameras.filter((cam) => {
      if (q && !(`${cam.name} ${cam.brand} ${cam.specs} ${cam.category}`.toLowerCase().includes(q))) return false;
      if (cat !== "ALL" && cam.category !== cat) return false;
      if (brand !== "ALL" && cam.brand !== brand) return false;
      if (avail === "AVAILABLE" && cam.availableStock <= 0) return false;
      if (!isNaN(maxPrice) && maxPrice > 0 && cam.dailyRate > maxPrice) return false;
      return true;
    });

    const grid = document.getElementById("camera-grid");
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:2.5rem;">
        <h3>No cameras match your current filters</h3>
        <p class="text-muted mt-1">Try clearing the max daily price or switching category filters.</p>
      </div>`;
      return;
    }

    grid.innerHTML = filtered.map((cam) => {
      const inStock = cam.availableStock > 0;
      const avg = getAvgRating(cam);
      const ratingBadge = avg
        ? `<span class="badge badge-amber">★ ${avg} (${cam.reviews.length})</span>`
        : `<span class="badge badge-gray">New Kit</span>`;

      return `
        <article class="camera-card">
          <div class="camera-thumb">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="badge badge-blue">${escapeHtml(cam.category)}</span>
              <span class="badge ${inStock ? "badge-green" : "badge-red"}">
                ${inStock ? `${cam.availableStock} / ${cam.totalStock} Available` : "Out of Stock"}
              </span>
            </div>
            <div>
              <div class="text-xs" style="opacity:0.8;text-transform:uppercase;letter-spacing:0.06em;">${escapeHtml(cam.brand)}</div>
              <h3 style="font-size:1.1rem;line-height:1.3;">${escapeHtml(cam.name)}</h3>
            </div>
          </div>
          <div class="camera-body">
            <div class="flex-wrap" style="justify-content:space-between;align-items:center;">
              ${ratingBadge}
              <span class="text-xs text-muted">Deposit: ${formatMoney(cam.deposit)}</span>
            </div>
            <p class="text-sm text-muted">${escapeHtml(cam.specs)}</p>
            <div class="camera-footer">
              <div>
                <span class="fw-bold" style="font-size:1.1rem;">${formatMoney(cam.dailyRate)}</span>
                <span class="text-xs text-muted">/ day</span>
              </div>
              <div class="flex-wrap">
                <button class="btn btn-secondary btn-sm" data-action="details" data-id="${cam.id}">Specs &amp; Reviews</button>
                <button class="btn btn-primary btn-sm" data-action="book" data-id="${cam.id}" ${inStock ? "" : "disabled"}>
                  ${inStock ? "Rent Now" : "Unavailable"}
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function openCameraDetails(cameraId) {
    const state = getState();
    const cam = state.cameras.find((c) => c.id === cameraId);
    if (!cam) return;
    activeDetailCameraId = cameraId;

    document.getElementById("detail-cam-title").textContent = cam.name;
    const btnBook = document.getElementById("btn-detail-book");
    btnBook.disabled = cam.availableStock <= 0;
    btnBook.textContent = cam.availableStock > 0 ? "Book This Camera" : "Currently Out of Stock";

    const reviewsHtml = cam.reviews && cam.reviews.length > 0
      ? cam.reviews.map((r) => `
          <div class="card mb-1" style="padding:0.85rem;background:var(--surface-muted);">
            <div style="display:flex;justify-content:space-between;">
              <strong>${escapeHtml(r.customerName)}</strong>
              <span class="badge badge-amber">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>
            </div>
            <p class="text-sm mt-1">${escapeHtml(r.comment)}</p>
            <div class="text-xs text-muted mt-1">${escapeHtml(r.date)}</div>
          </div>
        `).join("")
      : `<p class="text-sm text-muted">No customer reviews yet. Rent this kit to leave the first review!</p>`;

    document.getElementById("detail-cam-body").innerHTML = `
      <div class="flex-wrap mb-2">
        <span class="badge badge-blue">${escapeHtml(cam.brand)}</span>
        <span class="badge badge-purple">${escapeHtml(cam.category)}</span>
        <span class="badge ${cam.availableStock > 0 ? "badge-green" : "badge-red"}">
          ${cam.availableStock} of ${cam.totalStock} units ready
        </span>
      </div>
      <p class="mb-2">${escapeHtml(cam.specs)}</p>
      <div class="form-row mb-2">
        <div class="card" style="background:var(--surface-muted);">
          <div class="text-xs text-muted">DAILY RENTAL RATE</div>
          <div class="fw-bold" style="font-size:1.25rem;">${formatMoney(cam.dailyRate)} / day</div>
        </div>
        <div class="card" style="background:var(--surface-muted);">
          <div class="text-xs text-muted">REFUNDABLE SECURITY DEPOSIT</div>
          <div class="fw-bold" style="font-size:1.25rem;">${formatMoney(cam.deposit)}</div>
        </div>
      </div>
      <h4 class="mb-1">Included in Kit</h4>
      <ul style="padding-left:1.25rem;margin-bottom:1.25rem;" class="text-sm">
        ${cam.included.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
      <h4 class="mb-1">Customer Reviews (${cam.reviews.length})</h4>
      ${reviewsHtml}
    `;
    openModal("modal-camera-detail");
  }

  function initiateBooking(cameraId) {
    const state = getState();
    const user = getCurrentCustomer(state);
    if (!user) {
      pendingBookingCameraId = cameraId;
      showToast("Please sign in or register before making a rental.", "info");
      openModal("modal-login");
      return;
    }

    const cam = state.cameras.find((c) => c.id === cameraId);
    if (!cam || cam.availableStock <= 0) {
      showToast("This camera is currently unavailable.", "error");
      return;
    }

    document.getElementById("booking-camera-id").value = cam.id;
    document.getElementById("booking-camera-summary").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
        <div>
          <div class="text-xs text-muted">${escapeHtml(cam.brand)} • ${escapeHtml(cam.category)}</div>
          <strong>${escapeHtml(cam.name)}</strong>
        </div>
        <div class="text-sm">
          <strong>${formatMoney(cam.dailyRate)}/day</strong> + ${formatMoney(cam.deposit)} deposit
        </div>
      </div>
    `;

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const threeDays = new Date(today);
    threeDays.setDate(today.getDate() + 3);

    const startInput = document.getElementById("booking-start");
    const endInput = document.getElementById("booking-end");
    startInput.value = tomorrow.toISOString().split("T")[0];
    endInput.value = threeDays.toISOString().split("T")[0];

    const activeAddons = state.accessories.filter((a) => a.active && a.stock > 0);
    document.getElementById("booking-addons-list").innerHTML = activeAddons.map((acc) => `
      <label class="addon-item">
        <input type="checkbox" name="addon" value="${acc.id}" />
        <div>
          <div class="text-sm fw-bold">${escapeHtml(acc.name)}</div>
          <div class="text-xs text-muted">${escapeHtml(acc.category)} • +${formatMoney(acc.dailyRate)}/day</div>
        </div>
      </label>
    `).join("");

    document.getElementById("booking-fulfillment").value = "Store Pickup";
    document.getElementById("booking-address-wrap").classList.add("hidden");
    document.getElementById("booking-address").value = "";
    document.getElementById("booking-notes").value = "";

    updateBookingTotals();
    openModal("modal-booking");
  }

  function updateBookingTotals() {
    const state = getState();
    const camId = document.getElementById("booking-camera-id").value;
    const cam = state.cameras.find((c) => c.id === camId);
    if (!cam) return;

    const startStr = document.getElementById("booking-start").value;
    const endStr = document.getElementById("booking-end").value;
    const days = calcDays(startStr, endStr);

    const checkedAddons = [...document.querySelectorAll('#booking-addons-list input[name="addon"]:checked')]
      .map((el) => state.accessories.find((a) => a.id === el.value))
      .filter(Boolean);

    const addonsDaily = checkedAddons.reduce((sum, a) => sum + a.dailyRate, 0);
    const cameraSubtotal = cam.dailyRate * days;
    const addonsSubtotal = addonsDaily * days;
    const fulfillment = document.getElementById("booking-fulfillment").value;
    const deliveryFee = fulfillment === "Delivery" ? 25 : 0;
    const total = cameraSubtotal + addonsSubtotal + deliveryFee + cam.deposit;

    document.getElementById("booking-price-summary").innerHTML = `
      <div class="price-row"><span>Camera (${days} day${days > 1 ? "s" : ""} × ${formatMoney(cam.dailyRate)})</span><span>${formatMoney(cameraSubtotal)}</span></div>
      <div class="price-row"><span>Add-on Accessories (${checkedAddons.length} selected × ${days} day${days > 1 ? "s" : ""})</span><span>${formatMoney(addonsSubtotal)}</span></div>
      <div class="price-row"><span>Fulfillment (${escapeHtml(fulfillment)})</span><span>${formatMoney(deliveryFee)}</span></div>
      <div class="price-row"><span>Refundable Security Deposit</span><span>${formatMoney(cam.deposit)}</span></div>
      <div class="price-row price-total"><span>Total Payable</span><span>${formatMoney(total)}</span></div>
    `;
  }

  function statusBadgeClass(status) {
    if (status.includes("Completed") || status.includes("Verified")) return "badge-green";
    if (status.includes("Active") || status.includes("Ready") || status.includes("Approved")) return "badge-blue";
    if (status.includes("Pending")) return "badge-amber";
    if (status.includes("Cancelled") || status.includes("Flagged")) return "badge-red";
    return "badge-gray";
  }

  function renderMyRentals() {
    const state = getState();
    const user = getCurrentCustomer(state);
    const notice = document.getElementById("rentals-guest-notice");
    const content = document.getElementById("rentals-content");

    if (!user) {
      notice.classList.remove("hidden");
      content.classList.add("hidden");
      return;
    }

    notice.classList.add("hidden");
    content.classList.remove("hidden");

    const rentals = state.rentals.filter((r) => r.customerId === user.id);
    const tbody = document.getElementById("customer-rentals-tbody");

    if (rentals.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;">You haven't booked any rentals yet. Browse cameras to get started!</td></tr>`;
      return;
    }

    tbody.innerHTML = rentals.map((r) => {
      const cam = state.cameras.find((c) => c.id === r.cameraId);
      const accNames = (r.accessoryIds || [])
        .map((id) => state.accessories.find((a) => a.id === id)?.name)
        .filter(Boolean);

      return `
        <tr>
          <td><strong>${escapeHtml(r.id)}</strong><div class="text-xs text-muted">Booked ${escapeHtml(r.createdAt)}</div></td>
          <td>
            <strong>${escapeHtml(cam ? cam.name : r.cameraId)}</strong>
            ${accNames.length ? `<div class="text-xs text-muted mt-1">+ ${escapeHtml(accNames.join(", "))}</div>` : ""}
          </td>
          <td>
            <div>${escapeHtml(r.startDate)} → ${escapeHtml(r.endDate)}</div>
            <div class="text-xs text-muted">${r.days} day${r.days > 1 ? "s" : ""}</div>
          </td>
          <td>
            <div>${escapeHtml(r.fulfillment)}</div>
            <span class="badge badge-gray mt-1">${escapeHtml(r.deliveryStatus)}</span>
          </td>
          <td>
            <strong>${formatMoney(r.totalAmount)}</strong>
            <div class="mt-1"><span class="badge ${statusBadgeClass(r.paymentStatus)}">${escapeHtml(r.paymentStatus)}</span></div>
            ${r.refundStatus !== "None" ? `<div class="text-xs text-muted mt-1">${escapeHtml(r.refundStatus)} (${formatMoney(r.refundAmount)})</div>` : ""}
          </td>
          <td><span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span></td>
          <td>
            <div class="flex-wrap">
              <button class="btn btn-secondary btn-sm" data-action="view-doc" data-id="${r.id}">View Document</button>
              <button class="btn btn-primary btn-sm" data-action="open-review" data-cam="${r.cameraId}">Submit Review</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  function renderProfileTab() {
    const state = getState();
    const user = getCurrentCustomer(state);
    const loggedInBox = document.getElementById("profile-logged-in");
    const loggedOutBox = document.getElementById("profile-logged-out");

    if (!user) {
      loggedInBox.classList.add("hidden");
      loggedOutBox.classList.remove("hidden");
      return;
    }

    loggedOutBox.classList.add("hidden");
    loggedInBox.classList.remove("hidden");
    loggedInBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
        <div>
          <span class="badge badge-green mb-1">Verified Customer Account</span>
          <h2>${escapeHtml(user.fullName)}</h2>
        </div>
        <span class="text-xs text-muted">${escapeHtml(user.id)}</span>
      </div>
      <div class="form-row">
        <div class="card" style="background:var(--surface-muted);">
          <div class="text-xs text-muted">EMAIL</div>
          <div class="fw-bold">${escapeHtml(user.email)}</div>
        </div>
        <div class="card" style="background:var(--surface-muted);">
          <div class="text-xs text-muted">PHONE</div>
          <div class="fw-bold">${escapeHtml(user.phone)}</div>
        </div>
      </div>
      <div class="card mt-1" style="background:var(--surface-muted);">
        <div class="text-xs text-muted">IC / DRIVER'S LICENSE ON FILE</div>
        <div class="fw-bold">${escapeHtml(user.idNumber)}</div>
      </div>
    `;
  }

  function openRentalDocument(rentalId) {
    const state = getState();
    const r = state.rentals.find((item) => item.id === rentalId);
    if (!r) return;
    const cam = state.cameras.find((c) => c.id === r.cameraId);
    const cust = state.customers.find((c) => c.id === r.customerId);
    const accList = (r.accessoryIds || [])
      .map((id) => state.accessories.find((a) => a.id === id))
      .filter(Boolean);

    document.getElementById("printable-receipt").innerHTML = `
      <div style="border:1px solid var(--border);border-radius:10px;padding:1.5rem;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid var(--text);padding-bottom:1rem;margin-bottom:1rem;">
          <div>
            <h2 style="margin:0;">MIMIKO CAMERA RENTAL SYSTEM</h2>
            <div class="text-xs text-muted">Lot 14, Seksyen 7 Commercial Centre, 40000 Shah Alam, Selangor</div>
          </div>
          <div style="text-align:right;">
            <strong>RENTAL AGREEMENT &amp; RECEIPT</strong>
            <div class="text-sm">Booking ID: <strong>${escapeHtml(r.id)}</strong></div>
            <div class="text-xs text-muted">Issued: ${escapeHtml(r.createdAt)}</div>
          </div>
        </div>

        <div class="form-row mb-2">
          <div>
            <div class="text-xs text-muted">LESSEE / CUSTOMER</div>
            <strong>${escapeHtml(cust ? cust.fullName : "Customer")}</strong>
            <div class="text-sm">${escapeHtml(cust ? cust.email : "")} • ${escapeHtml(cust ? cust.phone : "")}</div>
            <div class="text-xs text-muted">ID / License: ${escapeHtml(cust ? cust.idNumber : "")}</div>
          </div>
          <div>
            <div class="text-xs text-muted">RENTAL PERIOD &amp; FULFILLMENT</div>
            <strong>${escapeHtml(r.startDate)} to ${escapeHtml(r.endDate)} (${r.days} days)</strong>
            <div class="text-sm">Method: ${escapeHtml(r.fulfillment)} (${escapeHtml(r.deliveryStatus)})</div>
            ${r.deliveryAddress ? `<div class="text-xs text-muted">Address: ${escapeHtml(r.deliveryAddress)}</div>` : ""}
          </div>
        </div>

        <table style="margin-bottom:1rem;border:1px solid var(--border);">
          <thead>
            <tr>
              <th>Item Description</th>
              <th>Rate / Day</th>
              <th>Days</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>${escapeHtml(cam ? cam.name : r.cameraId)}</strong><div class="text-xs text-muted">Primary Camera Kit</div></td>
              <td>${cam ? formatMoney(cam.dailyRate) : "-"}</td>
              <td>${r.days}</td>
              <td>${cam ? formatMoney(cam.dailyRate * r.days) : "-"}</td>
            </tr>
            ${accList.map((a) => `
              <tr>
                <td>${escapeHtml(a.name)} <span class="text-xs text-muted">(${escapeHtml(a.category)})</span></td>
                <td>${formatMoney(a.dailyRate)}</td>
                <td>${r.days}</td>
                <td>${formatMoney(a.dailyRate * r.days)}</td>
              </tr>
            `).join("")}
            ${r.deliveryFee > 0 ? `
              <tr>
                <td>Courier Delivery Service</td>
                <td>-</td>
                <td>-</td>
                <td>${formatMoney(r.deliveryFee)}</td>
              </tr>
            ` : ""}
            <tr>
              <td>Refundable Security Deposit</td>
              <td>-</td>
              <td>-</td>
              <td>${formatMoney(r.deposit)}</td>
            </tr>
          </tbody>
        </table>

        <div style="display:flex;justify-content:space-between;align-items:center;background:var(--surface-muted);padding:0.85rem 1rem;border-radius:8px;">
          <div>
            <span class="text-sm">Payment: <strong>${escapeHtml(r.paymentStatus)}</strong></span> •
            <span class="text-sm">Status: <strong>${escapeHtml(r.status)}</strong></span>
          </div>
          <div style="font-size:1.15rem;">Total: <strong>${formatMoney(r.totalAmount)}</strong></div>
        </div>

        <div class="text-xs text-muted mt-2">
          <strong>Rental Terms:</strong> Equipment must be returned by 6:00 PM on the end date in clean, working condition with all listed accessories. Late returns incur a 1-day surcharge per 24 hours. Security deposits are refunded upon technician check-in inspection.
        </div>
      </div>
    `;
    openModal("modal-document");
  }

  function openReviewModal(cameraId) {
    const state = getState();
    const user = getCurrentCustomer(state);
    if (!user) {
      showToast("Please sign in to submit a review.", "info");
      openModal("modal-login");
      return;
    }
    const cam = state.cameras.find((c) => c.id === cameraId);
    if (!cam) return;
    document.getElementById("review-camera-id").value = cam.id;
    document.getElementById("review-camera-name").textContent = `Reviewing: ${cam.name}`;
    document.getElementById("review-rating").value = "5";
    document.getElementById("review-comment").value = "";
    openModal("modal-review");
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll(".subtab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    ["browse", "rentals", "profile"].forEach((name) => {
      document.getElementById(`tab-${name}`).classList.toggle("hidden", name !== tabName);
    });
    if (tabName === "browse") renderCameras();
    if (tabName === "rentals") renderMyRentals();
    if (tabName === "profile") renderProfileTab();
  }

  function refreshAll() {
    renderNavbar();
    populateBrandFilter();
    renderCameras();
    renderMyRentals();
    renderProfileTab();
  }

  function registerCustomer(formData) {
    const state = getState();
    const email = formData.get("email").trim().toLowerCase();
    if (state.customers.some((c) => c.email.toLowerCase() === email)) {
      showToast("An account with this email already exists.", "error");
      return false;
    }
    const newCust = {
      id: "CUST-" + Math.floor(1000 + Math.random() * 9000),
      fullName: formData.get("fullName").trim(),
      email,
      phone: formData.get("phone").trim(),
      password: formData.get("password"),
      idNumber: formData.get("idNumber").trim()
    };
    state.customers.push(newCust);
    state.session.currentCustomerId = newCust.id;
    saveState(state);
    refreshAll();
    showToast(`Welcome, ${newCust.fullName}! Account created.`, "success");
    return true;
  }

  // Event Listeners
  document.addEventListener("click", (e) => {
    const closeTarget = e.target.closest("[data-close-modal]");
    if (closeTarget) {
      closeModal(closeTarget.dataset.closeModal);
      return;
    }

    const tabBtn = e.target.closest(".subtab-btn");
    if (tabBtn) {
      switchTab(tabBtn.dataset.tab);
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      const { action, id, cam } = actionEl.dataset;
      if (action === "details") openCameraDetails(id);
      if (action === "book") initiateBooking(id);
      if (action === "view-doc") openRentalDocument(id);
      if (action === "open-review") openReviewModal(cam);
    }
  });

  document.getElementById("btn-open-login").addEventListener("click", () => openModal("modal-login"));
  document.getElementById("btn-notice-login").addEventListener("click", () => openModal("modal-login"));
  document.getElementById("btn-open-register").addEventListener("click", () => openModal("modal-register"));

  document.getElementById("btn-logout").addEventListener("click", () => {
    const state = getState();
    state.session.currentCustomerId = null;
    saveState(state);
    refreshAll();
    showToast("Signed out of customer account.", "info");
  });

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    resetDemoData();
    refreshAll();
    showToast("Demo data restored to initial state.", "success");
  });

  document.getElementById("btn-fill-demo").addEventListener("click", () => {
    document.getElementById("login-email").value = "maya.lin@example.com";
    document.getElementById("login-password").value = "demo1234";
  });

  document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim().toLowerCase();
    const pass = document.getElementById("login-password").value;
    const state = getState();
    const user = state.customers.find((c) => c.email.toLowerCase() === email && c.password === pass);
    if (!user) {
      showToast("Invalid email or password.", "error");
      return;
    }
    state.session.currentCustomerId = user.id;
    saveState(state);
    closeModal("modal-login");
    refreshAll();
    showToast(`Signed in as ${user.fullName}`, "success");

    if (pendingBookingCameraId) {
      const camId = pendingBookingCameraId;
      pendingBookingCameraId = null;
      initiateBooking(camId);
    }
  });

  document.getElementById("modal-register-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (registerCustomer(new FormData(e.target))) {
      e.target.reset();
      closeModal("modal-register");
      if (pendingBookingCameraId) {
        const camId = pendingBookingCameraId;
        pendingBookingCameraId = null;
        initiateBooking(camId);
      }
    }
  });

  document.getElementById("inline-register-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (registerCustomer(new FormData(e.target))) {
      e.target.reset();
    }
  });

  document.getElementById("btn-detail-book").addEventListener("click", () => {
    closeModal("modal-camera-detail");
    if (activeDetailCameraId) initiateBooking(activeDetailCameraId);
  });

  ["filter-search", "filter-category", "filter-brand", "filter-availability", "filter-max-price"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderCameras);
    document.getElementById(id).addEventListener("change", renderCameras);
  });

  document.getElementById("booking-start").addEventListener("change", updateBookingTotals);
  document.getElementById("booking-end").addEventListener("change", updateBookingTotals);
  document.getElementById("booking-addons-list").addEventListener("change", updateBookingTotals);
  document.getElementById("booking-fulfillment").addEventListener("change", (e) => {
    const isDelivery = e.target.value === "Delivery";
    document.getElementById("booking-address-wrap").classList.toggle("hidden", !isDelivery);
    document.getElementById("booking-address").required = isDelivery;
    updateBookingTotals();
  });

  document.getElementById("booking-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const state = getState();
    const user = getCurrentCustomer(state);
    if (!user) return;

    const camId = document.getElementById("booking-camera-id").value;
    const cam = state.cameras.find((c) => c.id === camId);
    if (!cam) return;

    const startDate = document.getElementById("booking-start").value;
    const endDate = document.getElementById("booking-end").value;
    if (endDate <= startDate) {
      showToast("End date must be at least 1 day after start date.", "error");
      return;
    }

    const days = calcDays(startDate, endDate);
    const accessoryIds = [...document.querySelectorAll('#booking-addons-list input[name="addon"]:checked')].map((el) => el.value);
    const addonsDaily = accessoryIds.reduce((sum, id) => {
      const a = state.accessories.find((x) => x.id === id);
      return sum + (a ? a.dailyRate : 0);
    }, 0);

    const fulfillment = document.getElementById("booking-fulfillment").value;
    const deliveryFee = fulfillment === "Delivery" ? 25 : 0;
    const rentalSubtotal = (cam.dailyRate + addonsDaily) * days;
    const totalAmount = rentalSubtotal + deliveryFee + cam.deposit;

    const newRental = {
      id: "RNT-2026-" + Math.floor(100 + Math.random() * 900),
      customerId: user.id,
      cameraId: cam.id,
      accessoryIds,
      startDate,
      endDate,
      days,
      fulfillment,
      deliveryAddress: fulfillment === "Delivery" ? document.getElementById("booking-address").value.trim() : "",
      deliveryNotes: document.getElementById("booking-notes").value.trim(),
      deliveryStatus: fulfillment === "Delivery" ? "Scheduled" : "Store Pickup",
      rentalSubtotal,
      deliveryFee,
      deposit: cam.deposit,
      totalAmount,
      paymentStatus: "Unpaid / Pending",
      paymentVerifiedAt: "",
      status: "Pending Payment Verification",
      refundStatus: "None",
      refundAmount: 0,
      returnNotes: "",
      createdAt: new Date().toISOString().split("T")[0]
    };

    state.rentals.unshift(newRental);
    saveState(state);
    closeModal("modal-booking");
    refreshAll();
    switchTab("rentals");
    showToast(`Booking ${newRental.id} submitted! Awaiting payment verification.`, "success");
  });

  document.getElementById("review-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const state = getState();
    const user = getCurrentCustomer(state);
    if (!user) return;

    const camId = document.getElementById("review-camera-id").value;
    const cam = state.cameras.find((c) => c.id === camId);
    if (!cam) return;

    cam.reviews.unshift({
      id: "REV-" + Date.now(),
      customerName: user.fullName,
      rating: Number(document.getElementById("review-rating").value),
      comment: document.getElementById("review-comment").value.trim(),
      date: new Date().toISOString().split("T")[0]
    });

    saveState(state);
    closeModal("modal-review");
    refreshAll();
    showToast("Thank you! Your review is now live on the camera listing.", "success");
  });

  refreshAll();
})();
