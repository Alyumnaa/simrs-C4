(function () {
  "use strict";

  const ENTRIES_KEY = "simrs-ambulans-entries-v1";
  const REQUESTS_KEY = "simrs-ambulans-requests-v1";
  const entryDialog = document.getElementById("entry-dialog");
  const detailDialog = document.getElementById("detail-dialog");
  const requestDialog = document.getElementById("request-dialog");
  const entryForm = document.getElementById("entry-form");
  const filterForm = document.getElementById("filter-form");
  const rows = document.getElementById("log-rows");
  const storageMessage = document.getElementById("storage-message");
  const filterError = document.getElementById("filter-error");
  const entryError = document.getElementById("entry-error");
  const requestError = document.getElementById("request-error");
  const toast = document.getElementById("toast");
  const today = new Date();
  let entries = [];
  let visibleEntries = [];
  let editingId = null;
  let detailId = null;
  let filterStart = "";
  let filterEnd = "";
  let toastTimer;

  function localDateTime(date) {
    const pad = (value) => String(value).padStart(2, "0");
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) +
      "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
  }

  function makeDemoEntries() {
    const first = new Date(today);
    first.setDate(first.getDate() - 1);
    first.setHours(8, 15, 0, 0);
    const firstDeparture = new Date(first);
    firstDeparture.setMinutes(firstDeparture.getMinutes() + 12);
    const second = new Date(today);
    second.setHours(9, 40, 0, 0);
    const third = new Date(today);
    third.setHours(11, 5, 0, 0);
    return [
      { id: createId(), callTime: localDateTime(first), departureTime: localDateTime(firstDeparture) },
      { id: createId(), callTime: localDateTime(second), departureTime: "" },
      { id: createId(), callTime: localDateTime(third), departureTime: "" }
    ];
  }

  function createId() {
    return "amb-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function readEntries() {
    const saved = localStorage.getItem(ENTRIES_KEY);
    if (saved === null) {
      entries = makeDemoEntries();
      writeEntries(entries);
      return;
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new Error("Data log ambulans tersimpan tidak valid.");
    }
    entries = parsed;
  }

  function writeEntries(nextEntries) {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(nextEntries));
  }

  function showStorageError(message) {
    storageMessage.textContent = message;
    storageMessage.hidden = false;
  }

  function saveEntries(nextEntries) {
    try {
      writeEntries(nextEntries);
      entries = nextEntries;
      storageMessage.hidden = true;
      return true;
    } catch (error) {
      showStorageError("Data tidak dapat disimpan di perangkat ini. Periksa izin penyimpanan browser lalu coba lagi.");
      return false;
    }
  }

  function formatDateTime(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Waktu tidak valid";
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit", month: "short", year: "numeric"
    }).format(date);
  }

  function formatTime(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
  }

  function formatFullDateTime(value) {
    return formatDateTime(value) + " • " + formatTime(value) + " WIB";
  }

  function datePart(value) {
    return value.slice(0, 10);
  }

  function updateStats(filtered) {
    const todayText = localDateTime(new Date()).slice(0, 10);
    document.getElementById("stat-total").textContent = String(filtered.length);
    document.getElementById("stat-pending").textContent = String(filtered.filter((entry) => !entry.departureTime).length);
    document.getElementById("stat-today").textContent = String(entries.filter((entry) => datePart(entry.callTime) === todayText).length);
  }

  function render() {
    const filtered = entries
      .filter((entry) => (!filterStart || datePart(entry.callTime) >= filterStart) && (!filterEnd || datePart(entry.callTime) <= filterEnd))
      .sort((a, b) => b.callTime.localeCompare(a.callTime));
    visibleEntries = filtered;
    rows.replaceChildren();
    filtered.forEach((entry, index) => {
      const row = document.createElement("tr");
      const number = document.createElement("td");
      number.textContent = String(index + 1).padStart(2, "0");
      row.appendChild(number);
      row.appendChild(makeDateCell(entry.callTime));
      const departure = document.createElement("td");
      if (entry.departureTime) departure.appendChild(makeDateContent(entry.departureTime));
      else {
        const pending = document.createElement("span");
        pending.className = "pending-badge";
        pending.textContent = "Belum diisi";
        departure.appendChild(pending);
      }
      row.appendChild(departure);
      const actions = document.createElement("td");
      const actionGroup = document.createElement("div");
      actionGroup.className = "row-actions";
      actionGroup.appendChild(makeActionButton("Detail", "detail", entry.id));
      actionGroup.appendChild(makeActionButton("Edit", "edit", entry.id));
      actions.appendChild(actionGroup);
      row.appendChild(actions);
      rows.appendChild(row);
    });
    document.getElementById("empty-state").hidden = filtered.length !== 0;
    document.querySelector(".table-wrap").hidden = filtered.length === 0;
    document.querySelector(".table-footer").hidden = filtered.length === 0;
    document.getElementById("record-count").textContent = filtered.length + " data";
    document.getElementById("result-summary").textContent = filtered.length
      ? "Daftar waktu telepon dan kepastian keberangkatan ambulans."
      : "Tidak ada panggilan yang sesuai dengan filter tanggal.";
    updateStats(filtered);
  }

  function makeDateContent(value) {
    const wrapper = document.createElement("span");
    const main = document.createElement("span");
    const sub = document.createElement("span");
    main.className = "datetime-main";
    sub.className = "datetime-sub";
    main.textContent = formatDateTime(value);
    sub.textContent = formatTime(value) + " WIB";
    wrapper.append(main, sub);
    return wrapper;
  }

  function makeDateCell(value) {
    const cell = document.createElement("td");
    cell.appendChild(makeDateContent(value));
    return cell;
  }

  function makeActionButton(label, action, id) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "action-button";
    button.dataset.action = action;
    button.dataset.id = id;
    button.textContent = label;
    button.setAttribute("aria-label", label + " data panggilan");
    return button;
  }

  function setError(element, message) {
    element.textContent = message;
    element.hidden = !message;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3000);
  }

  function openAddDialog(entry) {
    editingId = entry ? entry.id : null;
    entryForm.reset();
    setError(entryError, "");
    document.getElementById("entry-dialog-title").textContent = entry ? "Edit Data" : "Tambah Data";
    document.getElementById("call-time").value = entry ? entry.callTime : localDateTime(new Date());
    document.getElementById("departure-time").value = entry ? entry.departureTime : "";
    entryDialog.showModal();
  }

  function openDetail(id) {
    const entry = entries.find((item) => item.id === id);
    if (!entry) return;
    detailId = id;
    document.getElementById("detail-number").textContent = String(visibleEntries.findIndex((item) => item.id === id) + 1).padStart(2, "0");
    document.getElementById("detail-call").textContent = formatFullDateTime(entry.callTime);
    document.getElementById("detail-departure").textContent = entry.departureTime ? formatFullDateTime(entry.departureTime) : "Belum diisi";
    const status = document.getElementById("detail-status");
    status.textContent = entry.departureTime ? "Keberangkatan terkonfirmasi" : "Menunggu kepastian";
    status.className = entry.departureTime ? "" : "status-pending";
    detailDialog.showModal();
  }

  function isValidDateTime(value) {
    return Boolean(value) && !Number.isNaN(new Date(value).getTime());
  }

  document.getElementById("open-add").addEventListener("click", () => openAddDialog(null));
  document.getElementById("empty-add").addEventListener("click", () => openAddDialog(null));
  document.getElementById("open-request").addEventListener("click", () => {
    requestDialog.showModal();
  });
  document.querySelector('.nav-item[href="#permintaan"]').addEventListener("click", (event) => {
    event.preventDefault();
    requestDialog.showModal();
  });
  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById(button.dataset.close).close());
  });

  entryForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const callTime = document.getElementById("call-time").value;
    const departureTime = document.getElementById("departure-time").value;
    if (!isValidDateTime(callTime)) {
      setError(entryError, "Tanggal dan jam telepon wajib diisi dengan waktu yang valid.");
      return;
    }
    if (departureTime && !isValidDateTime(departureTime)) {
      setError(entryError, "Tanggal dan jam kepastian berangkat tidak valid.");
      return;
    }
    if (departureTime && new Date(departureTime) < new Date(callTime)) {
      setError(entryError, "Waktu kepastian berangkat tidak boleh lebih awal dari waktu telepon.");
      return;
    }
    const updated = editingId
      ? entries.map((entry) => entry.id === editingId ? { ...entry, callTime, departureTime } : entry)
      : [{ id: createId(), callTime, departureTime }, ...entries];
    if (!saveEntries(updated)) return;
    entryDialog.close();
    render();
    showToast(editingId ? "Data panggilan berhasil diperbarui." : "Data panggilan berhasil ditambahkan.");
    editingId = null;
  });

  rows.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    if (button.dataset.action === "detail") openDetail(button.dataset.id);
    if (button.dataset.action === "edit") openAddDialog(entries.find((entry) => entry.id === button.dataset.id));
  });

  document.getElementById("detail-edit").addEventListener("click", () => {
    const entry = entries.find((item) => item.id === detailId);
    detailDialog.close();
    if (entry) openAddDialog(entry);
  });

  filterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const start = document.getElementById("filter-start").value;
    const end = document.getElementById("filter-end").value;
    if (start && end && start > end) {
      setError(filterError, "Rentang tanggal tidak valid. Tanggal Mulai harus sebelum atau sama dengan tanggal Akhir.");
      return;
    }
    setError(filterError, "");
    filterStart = start;
    filterEnd = end;
    render();
  });

  document.getElementById("reset-filter").addEventListener("click", () => {
    filterForm.reset();
    filterStart = "";
    filterEnd = "";
    setError(filterError, "");
    render();
  });

  document.getElementById("request-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.requester.trim() || !data.contact.trim() || !data.pickup.trim() || !data.destination.trim()) {
      setError(requestError, "Lengkapi nama pemohon atau unit, kontak, lokasi penjemputan, dan tujuan.");
      return;
    }
    try {
      const existing = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
      if (!Array.isArray(existing)) throw new Error("Data permintaan tersimpan tidak valid.");
      existing.unshift({ id: createId(), createdAt: new Date().toISOString(), ...data });
      localStorage.setItem(REQUESTS_KEY, JSON.stringify(existing));
    } catch (error) {
      setError(requestError, "Draf permintaan tidak dapat disimpan. Periksa izin penyimpanan browser lalu coba lagi.");
      return;
    }
    form.reset();
    setError(requestError, "");
    requestDialog.close();
    showToast("Draf permintaan ambulans tersimpan di perangkat ini.");
  });

  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  try {
    readEntries();
  } catch (error) {
    entries = [];
    showStorageError("Data demo gagal dimuat dari penyimpanan browser. " + error.message);
  }
  render();
})();
