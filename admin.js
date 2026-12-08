/* Mimiko Camera Rental System - Admin Operations Controller */
(function () {
  const {
    getState,
    saveState,
    resetDemoData,
    formatMoney,
    showToast,
    escapeHtml
  } = window.MimikoStore;

  function openModal(id) {
    document.getElementById(id).classList.add("open");
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove("open");
  }

  function badgeClass(val) {
    if (val.includes("Completed") || val.includes("Verified") || val.includes("Delivered") || val.includes("Refunded")) return "badge-green";
    if (val.includes("Active") || val.includes("Ready") || val.includes("Approved") || val.includes("Out for Delivery")) return "badge-blue";
    if (val.includes("Pending") || val.includes("Scheduled")) return "badge-amber";
    if (val.includes("Cancelled") || val.includes("Flagged")) return "badge-red";
    return "badge-gray";
  }

  function renderKPIs() {
    const state = getState();
    const pendingPay = state.rentals.filter((r) => r.paymentStatus === "Unpaid / Pending").length;
    const activeOut = state.rentals.filter((r) => r.status === "Picked Up / Active").length;
    const readyUnits = state.cameras.reduce((sum, c) => sum + Number(c.availableStock), 0);
    const verifiedRev = state.rentals
      .filter((r) => r.paymentStatus === "Verified" && r.status !== "Cancelled")
      .reduce((sum, r) => sum + Number(r.rentalSubtotal) + Number(r.deliveryFee), 0);

    document.getElementById("admin-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Pending Payments</div>
        <div class="kpi-value" style="color:var(--warning);">${pendingPay}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Active Rentals Out</div>
        <div class="kpi-value" style="color:var(--primary);">${activeOut}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Available Camera Units</div>
        <div class="kpi-value" style="color:var(--success);">${readyUnits}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Verified Rental Revenue</div>
        <div class="kpi-value">${formatMoney(verifiedRev)}</div>
      </div>
    `;
  }

  function renderAdminRentals() {
    const state = getState();
    const q = document.getElementById("admin-rental-search").value.trim().toLowerCase();
    const statusFilter = document.getElementById("admin-rental-status").value;
    const payFilter = document.getElementById("admin-payment-filter").value;

    const list = state.rentals.filter((r) => {
      const cust = state.customers.find((c) => c.id === r.customerId);
      const cam = state.cameras.find((c) => c.id === r.cameraId);
      const hay = `${r.id} ${cust ? cust.fullName : ""} ${cam ? cam.name : ""}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (payFilter !== "ALL" && r.paymentStatus !== payFilter) return false;
      return true;
    });

    const tbody = document.getElementById("admin-rentals-tbody");
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;">No bookings match the selected filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((r) => {
      const cust = state.customers.find((c) => c.id === r.customerId);
      const cam = state.cameras.find((c) => c.id === r.cameraId);
      const isClosed = r.status === "Returned / Completed" || r.status === "Cancelled";

      return `
        <tr>
          <td>
            <strong>${escapeHtml(r.id)}</strong>
            <div class="text-sm">${escapeHtml(cust ? cust.fullName : r.customerId)}</div>
            <div class="text-xs text-muted">${escapeHtml(cust ? cust.phone : "")}</div>
          </td>
          <td>
            <strong>${escapeHtml(cam ? cam.name : r.cameraId)}</strong>
            <div class="text-xs text-muted">${escapeHtml(r.startDate)} → ${escapeHtml(r.endDate)} (${r.days}d)</div>
            <div class="text-xs text-muted">Total: <strong>${formatMoney(r.totalAmount)}</strong> (Dep: ${formatMoney(r.deposit)})</div>
          </td>
          <td>
            <span class="badge ${badgeClass(r.paymentStatus)}">${escapeHtml(r.paymentStatus)}</span>
            ${r.paymentVerifiedAt ? `<div class="text-xs text-muted mt-1">${escapeHtml(r.paymentVerifiedAt)}</div>` : ""}
            <div class="flex-wrap mt-1">
              ${r.paymentStatus !== "Verified" ? `<button class="btn btn-success btn-sm" data-action="verify-pay" data-id="${r.id}">Verify</button>` : ""}
              ${r.paymentStatus === "Unpaid / Pending" ? `<button class="btn btn-danger btn-sm" data-action="flag-pay" data-id="${r.id}">Flag</button>` : ""}
            </div>
          </td>
          <td>
            <span class="badge ${badgeClass(r.status)}">${escapeHtml(r.status)}</span>
            ${r.returnNotes ? `<div class="text-xs text-muted mt-1">Note: ${escapeHtml(r.returnNotes)}</div>` : ""}
          </td>
          <td>
            <span class="badge ${r.refundStatus === "None" ? "badge-gray" : "badge-purple"}">${escapeHtml(r.refundStatus)}</span>
            ${r.refundAmount > 0 ? `<div class="text-xs fw-bold mt-1">${formatMoney(r.refundAmount)}</div>` : ""}
          </td>
          <td>
            <div class="flex-wrap">
              <button class="btn btn-secondary btn-sm" data-action="inspect" data-id="${r.id}">Inspect</button>
              ${r.status === "Pending Payment Verification" ? `<button class="btn btn-primary btn-sm" data-action="approve" data-id="${r.id}">Approve</button>` : ""}
              ${(r.status === "Approved" || r.status === "Pending Payment Verification") ? `<button class="btn btn-primary btn-sm" data-action="ready" data-id="${r.id}">Mark Ready</button>` : ""}
              ${(r.status === "Ready for Pickup" || r.status === "Approved") ? `<button class="btn btn-success btn-sm" data-action="pickup" data-id="${r.id}">Perform Pickup</button>` : ""}
              ${r.status === "Picked Up / Active" ? `<button class="btn btn-warning btn-sm" data-action="open-return" data-id="${r.id}">Perform Return</button>` : ""}
              ${!isClosed ? `<button class="btn btn-danger btn-sm" data-action="cancel" data-id="${r.id}">Cancel</button>` : ""}
              ${(r.status === "Returned / Completed" || r.status === "Cancelled") ? `<button class="btn btn-secondary btn-sm" data-action="open-refund" data-id="${r.id}">Process Refund</button>` : ""}
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  function renderDeliveryQueue() {
    const state = getState();
    const tbody = document.getElementById("admin-delivery-tbody");
    tbody.innerHTML = state.rentals.map((r) => {
      const cust = state.customers.find((c) => c.id === r.customerId);
      const cam = state.cameras.find((c) => c.id === r.cameraId);
      return `
        <tr>
          <td><strong>${escapeHtml(r.id)}</strong></td>
          <td>${escapeHtml(cust ? cust.fullName : r.customerId)}<div class="text-xs text-muted">${escapeHtml(cust ? cust.phone : "")}</div></td>
          <td>${escapeHtml(cam ? cam.name : r.cameraId)}</td>
          <td><span class="badge ${r.fulfillment === "Delivery" ? "badge-purple" : "badge-gray"}">${escapeHtml(r.fulfillment)}</span></td>
          <td>
            <div>${r.deliveryAddress ? escapeHtml(r.deliveryAddress) : "<span class='text-muted'>Counter Pickup — Shah Alam</span>"}</div>
            ${r.deliveryNotes ? `<div class="text-xs text-muted mt-1">Note: ${escapeHtml(r.deliveryNotes)}</div>` : ""}
          </td>
          <td><span class="badge ${badgeClass(r.deliveryStatus)}">${escapeHtml(r.deliveryStatus)}</span></td>
          <td>
            <select data-action="delivery-status" data-id="${r.id}" style="min-width:165px;">
              ${["Store Pickup", "Scheduled", "Out for Delivery", "Delivered"].map((st) => `
                <option value="${st}" ${r.deliveryStatus === st ? "selected" : ""}>${st}</option>
              `).join("")}
            </select>
          </td>
        </tr>
      `;
    }).join("");
  }

  function renderCamerasTable() {
    const state = getState();
    const tbody = document.getElementById("admin-cameras-tbody");
    tbody.innerHTML = state.cameras.map((c) => `
      <tr>
        <td>
          <strong>${escapeHtml(c.name)}</strong>
          <div class="text-xs text-muted">${escapeHtml(c.id)} • ${escapeHtml(c.specs)}</div>
        </td>
        <td>${escapeHtml(c.brand)}<div class="text-xs text-muted">${escapeHtml(c.category)}</div></td>
        <td>${formatMoney(c.dailyRate)}</td>
        <td>${formatMoney(c.deposit)}</td>
        <td>
          <span class="badge ${c.availableStock > 0 ? "badge-green" : "badge-red"}">
            ${c.availableStock} / ${c.totalStock}
          </span>
        </td>
        <td>
          <div class="flex-wrap">
            <button class="btn btn-secondary btn-sm" data-action="toggle-cam" data-id="${c.id}">
              ${c.availableStock > 0 ? "Set Unavailable" : "Restock 1"}
            </button>
            <button class="btn btn-primary btn-sm" data-action="edit-cam" data-id="${c.id}">Edit</button>
            <button class="btn btn-danger btn-sm" data-action="delete-cam" data-id="${c.id}">Delete</button>
          </div>
        </td>
      </tr>
    `).join("");
  }

  function renderAccessoriesTable() {
    const state = getState();
    const tbody = document.getElementById("admin-accessories-tbody");
    tbody.innerHTML = state.accessories.map((a) => `
      <tr>
        <td><strong>${escapeHtml(a.name)}</strong><div class="text-xs text-muted">${escapeHtml(a.id)}</div></td>
        <td>${escapeHtml(a.category)}</td>
        <td>${formatMoney(a.dailyRate)}</td>
        <td>${a.stock}</td>
        <td><span class="badge ${a.active ? "badge-green" : "badge-gray"}">${a.active ? "Active" : "Hidden"}</span></td>
        <td>
          <div class="flex-wrap">
            <button class="btn btn-secondary btn-sm" data-action="toggle-acc" data-id="${a.id}">
              ${a.active ? "Disable" : "Enable"}
            </button>
            <button class="btn btn-primary btn-sm" data-action="edit-acc" data-id="${a.id}">Edit</button>
            <button class="btn btn-danger btn-sm" data-action="delete-acc" data-id="${a.id}">Delete</button>
          </div>
        </td>
      </tr>
    `).join("");
  }

  function refreshAll() {
    renderKPIs();
    renderAdminRentals();
    renderDeliveryQueue();
    renderCamerasTable();
    renderAccessoriesTable();
  }

  // Operations Handlers
  function handleRentalAction(action, id) {
    const state = getState();
    const r = state.rentals.find((item) => item.id === id);
    if (!r) return;
    const cam = state.cameras.find((c) => c.id === r.cameraId);

    if (action === "verify-pay") {
      r.paymentStatus = "Verified";
      r.paymentVerifiedAt = new Date().toISOString().replace("T", " ").slice(0, 16);
      if (r.status === "Pending Payment Verification") r.status = "Approved";
      saveState(state);
      refreshAll();
      showToast(`Payment verified for ${r.id}.`, "success");
    } else if (action === "flag-pay") {
      r.paymentStatus = "Flagged / Rejected";
      saveState(state);
      refreshAll();
      showToast(`Payment flagged for ${r.id}.`, "error");
    } else if (action === "approve") {
      r.status = "Approved";
      saveState(state);
      refreshAll();
      showToast(`Booking ${r.id} approved.`, "success");
    } else if (action === "ready") {
      r.status = "Ready for Pickup";
      saveState(state);
      refreshAll();
      showToast(`Booking ${r.id} marked ready for pickup/dispatch.`, "info");
    } else if (action === "pickup") {
      if (cam && cam.availableStock > 0) {
        cam.availableStock -= 1;
      }
      (r.accessoryIds || []).forEach((accId) => {
        const acc = state.accessories.find((a) => a.id === accId);
        if (acc && acc.stock > 0) acc.stock -= 1;
      });
      r.status = "Picked Up / Active";
      saveState(state);
      refreshAll();
      showToast(`Pickup confirmed for ${r.id}. Stock decremented.`, "success");
    } else if (action === "cancel") {
      if (r.status === "Picked Up / Active" && cam) {
        cam.availableStock = Math.min(cam.totalStock, cam.availableStock + 1);
      }
      r.status = "Cancelled";
      saveState(state);
      refreshAll();
      showToast(`Booking ${r.id} cancelled.`, "info");
    } else if (action === "inspect") {
      const cust = state.customers.find((c) => c.id === r.customerId);
      const accNames = (r.accessoryIds || []).map((aid) => state.accessories.find((a) => a.id === aid)?.name).filter(Boolean);
      document.getElementById("inspect-rental-body").innerHTML = `
        <p><strong>Booking ID:</strong> ${escapeHtml(r.id)}</p>
        <p><strong>Customer:</strong> ${escapeHtml(cust ? `${cust.fullName} (${cust.email}, ID: ${cust.idNumber})` : r.customerId)}</p>
        <p><strong>Camera:</strong> ${escapeHtml(cam ? cam.name : r.cameraId)}</p>
        <p><strong>Add-ons:</strong> ${accNames.length ? escapeHtml(accNames.join(", ")) : "None"}</p>
        <p><strong>Schedule:</strong> ${escapeHtml(r.startDate)} to ${escapeHtml(r.endDate)} (${r.days} days)</p>
        <p><strong>Fulfillment:</strong> ${escapeHtml(r.fulfillment)} — ${escapeHtml(r.deliveryStatus)}</p>
        ${r.deliveryAddress ? `<p><strong>Delivery Address:</strong> ${escapeHtml(r.deliveryAddress)}</p>` : ""}
        ${r.deliveryNotes ? `<p><strong>Customer Notes:</strong> ${escapeHtml(r.deliveryNotes)}</p>` : ""}
        <p class="mt-1"><strong>Financials:</strong> Subtotal ${formatMoney(r.rentalSubtotal)} + Delivery ${formatMoney(r.deliveryFee)} + Deposit ${formatMoney(r.deposit)} = <strong>${formatMoney(r.totalAmount)}</strong></p>
      `;
      openModal("modal-inspect-rental");
    } else if (action === "open-return") {
      document.getElementById("return-rental-id").value = r.id;
      document.getElementById("return-notes").value = "";
      openModal("modal-return");
    } else if (action === "open-refund") {
      document.getElementById("refund-rental-id").value = r.id;
      document.getElementById("refund-summary").innerHTML = `
        <strong>${escapeHtml(r.id)}</strong> • Total Paid: ${formatMoney(r.totalAmount)} (Deposit: ${formatMoney(r.deposit)})
      `;
      document.getElementById("refund-type").value = r.status === "Cancelled" ? "Full Refund" : "Deposit Refunded";
      document.getElementById("refund-amount").value = r.status === "Cancelled" ? r.totalAmount : r.deposit;
      openModal("modal-refund");
    }
  }

  function openCameraCrud(camId = null) {
    const state = getState();
    const cam = camId ? state.cameras.find((c) => c.id === camId) : null;
    document.getElementById("camera-crud-title").textContent = cam ? "Edit Camera" : "Add New Camera";
    document.getElementById("cam-crud-id").value = cam ? cam.id : "";
    document.getElementById("cam-crud-name").value = cam ? cam.name : "";
    document.getElementById("cam-crud-brand").value = cam ? cam.brand : "";
    document.getElementById("cam-crud-category").value = cam ? cam.category : "Mirrorless";
    document.getElementById("cam-crud-rate").value = cam ? cam.dailyRate : 120;
    document.getElementById("cam-crud-deposit").value = cam ? cam.deposit : 350;
    document.getElementById("cam-crud-total").value = cam ? cam.totalStock : 2;
    document.getElementById("cam-crud-avail").value = cam ? cam.availableStock : 2;
    document.getElementById("cam-crud-specs").value = cam ? cam.specs : "";
    document.getElementById("cam-crud-included").value = cam ? cam.included.join(", ") : "";
    openModal("modal-camera-crud");
  }

  function openAccessoryCrud(accId = null) {
    const state = getState();
    const acc = accId ? state.accessories.find((a) => a.id === accId) : null;
    document.getElementById("acc-crud-title").textContent = acc ? "Edit Accessory" : "Add New Accessory";
    document.getElementById("acc-crud-id").value = acc ? acc.id : "";
    document.getElementById("acc-crud-name").value = acc ? acc.name : "";
    document.getElementById("acc-crud-category").value = acc ? acc.category : "Lenses";
    document.getElementById("acc-crud-rate").value = acc ? acc.dailyRate : 30;
    document.getElementById("acc-crud-stock").value = acc ? acc.stock : 4;
    document.getElementById("acc-crud-active").value = acc ? String(acc.active) : "true";
    openModal("modal-accessory-crud");
  }

  // Event Delegation
  document.addEventListener("click", (e) => {
    const closeTarget = e.target.closest("[data-close-modal]");
    if (closeTarget) {
      closeModal(closeTarget.dataset.closeModal);
      return;
    }

    const tabBtn = e.target.closest(".subtab-btn");
    if (tabBtn) {
      const tabName = tabBtn.dataset.tab;
      document.querySelectorAll(".subtab-btn").forEach((b) => b.classList.toggle("active", b === tabBtn));
      ["rentals", "delivery", "cameras", "accessories"].forEach((name) => {
        document.getElementById(`tab-${name}`).classList.toggle("hidden", name !== tabName);
      });
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (!actionEl) return;
    const { action, id } = actionEl.dataset;

    if (["verify-pay", "flag-pay", "approve", "ready", "pickup", "cancel", "inspect", "open-return", "open-refund"].includes(action)) {
      handleRentalAction(action, id);
    } else if (action === "toggle-cam") {
      const state = getState();
      const cam = state.cameras.find((c) => c.id === id);
      if (cam) {
        cam.availableStock = cam.availableStock > 0 ? 0 : 1;
        saveState(state);
        refreshAll();
        showToast(`Updated availability for ${cam.name}.`, "info");
      }
    } else if (action === "edit-cam") {
      openCameraCrud(id);
    } else if (action === "delete-cam") {
      const state = getState();
      state.cameras = state.cameras.filter((c) => c.id !== id);
      saveState(state);
      refreshAll();
      showToast("Camera removed from catalog.", "info");
    } else if (action === "toggle-acc") {
      const state = getState();
      const acc = state.accessories.find((a) => a.id === id);
      if (acc) {
        acc.active = !acc.active;
        saveState(state);
        refreshAll();
        showToast(`${acc.name} is now ${acc.active ? "active" : "hidden"}.`, "info");
      }
    } else if (action === "edit-acc") {
      openAccessoryCrud(id);
    } else if (action === "delete-acc") {
      const state = getState();
      state.accessories = state.accessories.filter((a) => a.id !== id);
      saveState(state);
      refreshAll();
      showToast("Accessory deleted.", "info");
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.dataset.action === "delivery-status") {
      const state = getState();
      const r = state.rentals.find((item) => item.id === e.target.dataset.id);
      if (r) {
        r.deliveryStatus = e.target.value;
        saveState(state);
        refreshAll();
        showToast(`Delivery status updated to "${r.deliveryStatus}".`, "success");
      }
    }
  });

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    resetDemoData();
    refreshAll();
    showToast("Demo data restored to initial state.", "success");
  });

  ["admin-rental-search", "admin-rental-status", "admin-payment-filter"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderAdminRentals);
    document.getElementById(id).addEventListener("change", renderAdminRentals);
  });

  document.getElementById("return-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const state = getState();
    const id = document.getElementById("return-rental-id").value;
    const r = state.rentals.find((item) => item.id === id);
    if (!r) return;

    const cam = state.cameras.find((c) => c.id === r.cameraId);
    if (cam) {
      cam.availableStock = Math.min(cam.totalStock, cam.availableStock + 1);
    }
    (r.accessoryIds || []).forEach((accId) => {
      const acc = state.accessories.find((a) => a.id === accId);
      if (acc) acc.stock += 1;
    });

    r.status = "Returned / Completed";
    r.returnNotes = document.getElementById("return-notes").value.trim() || "Returned in good condition.";
    saveState(state);
    closeModal("modal-return");
    refreshAll();
    showToast(`Return completed for ${r.id}. Inventory restored.`, "success");
  });

  document.getElementById("refund-type").addEventListener("change", (e) => {
    const state = getState();
    const id = document.getElementById("refund-rental-id").value;
    const r = state.rentals.find((item) => item.id === id);
    if (!r) return;
    if (e.target.value === "Deposit Refunded") document.getElementById("refund-amount").value = r.deposit;
    if (e.target.value === "Full Refund") document.getElementById("refund-amount").value = r.totalAmount;
  });

  document.getElementById("refund-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const state = getState();
    const id = document.getElementById("refund-rental-id").value;
    const r = state.rentals.find((item) => item.id === id);
    if (!r) return;

    r.refundStatus = document.getElementById("refund-type").value;
    r.refundAmount = Number(document.getElementById("refund-amount").value);
    saveState(state);
    closeModal("modal-refund");
    refreshAll();
    showToast(`Processed ${r.refundStatus} (${formatMoney(r.refundAmount)}) for ${r.id}.`, "success");
  });

  document.getElementById("btn-add-camera").addEventListener("click", () => openCameraCrud());

  document.getElementById("camera-crud-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const state = getState();
    const existingId = document.getElementById("cam-crud-id").value;
    const payload = {
      name: document.getElementById("cam-crud-name").value.trim(),
      brand: document.getElementById("cam-crud-brand").value.trim(),
      category: document.getElementById("cam-crud-category").value,
      dailyRate: Number(document.getElementById("cam-crud-rate").value),
      deposit: Number(document.getElementById("cam-crud-deposit").value),
      totalStock: Number(document.getElementById("cam-crud-total").value),
      availableStock: Number(document.getElementById("cam-crud-avail").value),
      specs: document.getElementById("cam-crud-specs").value.trim(),
      included: document.getElementById("cam-crud-included").value.split(",").map((s) => s.trim()).filter(Boolean)
    };

    if (existingId) {
      const idx = state.cameras.findIndex((c) => c.id === existingId);
      if (idx !== -1) state.cameras[idx] = { ...state.cameras[idx], ...payload };
      showToast(`Updated ${payload.name}.`, "success");
    } else {
      state.cameras.push({
        id: "CAM-" + Math.floor(10 + Math.random() * 89),
        ...payload,
        reviews: []
      });
      showToast(`Added ${payload.name} to fleet.`, "success");
    }

    saveState(state);
    closeModal("modal-camera-crud");
    refreshAll();
  });

  document.getElementById("btn-add-accessory").addEventListener("click", () => openAccessoryCrud());

  document.getElementById("accessory-crud-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const state = getState();
    const existingId = document.getElementById("acc-crud-id").value;
    const payload = {
      name: document.getElementById("acc-crud-name").value.trim(),
      category: document.getElementById("acc-crud-category").value,
      dailyRate: Number(document.getElementById("acc-crud-rate").value),
      stock: Number(document.getElementById("acc-crud-stock").value),
      active: document.getElementById("acc-crud-active").value === "true"
    };

    if (existingId) {
      const idx = state.accessories.findIndex((a) => a.id === existingId);
      if (idx !== -1) state.accessories[idx] = { ...state.accessories[idx], ...payload };
      showToast(`Updated ${payload.name}.`, "success");
    } else {
      state.accessories.push({
        id: "ACC-" + Math.floor(10 + Math.random() * 89),
        ...payload
      });
      showToast(`Added ${payload.name}.`, "success");
    }

    saveState(state);
    closeModal("modal-accessory-crud");
    refreshAll();
  });

  refreshAll();
})();
