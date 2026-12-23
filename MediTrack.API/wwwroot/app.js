const TOKEN_KEY = "meditrack.jwt";
const state = {
  authMode: "login",
  doctors: [],
  patients: [],
  editingPatientId: null
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function decodeToken(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return {};
  }
}

function getTokenRole() {
  const payload = decodeToken(getToken());
  return payload.role || payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] || "User";
}

async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(path, { ...options, headers });
  const contentType = response.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) data = await response.json();

  if (!response.ok) {
    let message = data?.message || data?.title || `Request failed (${response.status})`;
    if (data?.errors) message = Object.values(data.errors).flat().join(" ");
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

function toast(message, type = "success") {
  const node = document.createElement("div");
  node.className = `toast ${type}`;
  node.textContent = message;
  $("#toast-container").append(node);
  setTimeout(() => node.remove(), 3800);
}

function showModal(id) {
  $(`#${id}`).classList.remove("hidden");
}

function closeModal(id) {
  $(`#${id}`).classList.add("hidden");
}

function setLoading(type, loading) {
  $(`#${type}-loading`).classList.toggle("hidden", !loading);
  $(`#${type}-empty`).classList.add("hidden");
}

function switchView(viewName) {
  $$(".view").forEach((view) => view.classList.remove("active"));
  $(`#${viewName}-view`).classList.add("active");
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === viewName));
  $("#page-title").textContent = viewName.charAt(0).toUpperCase() + viewName.slice(1);
  $("#sidebar").classList.remove("open");

  if (viewName === "doctors") loadDoctors();
  if (viewName === "patients") loadPatients();
}

function updateAuthUI() {
  const token = getToken();
  const authenticated = Boolean(token);
  $("#auth-button").classList.toggle("hidden", authenticated);
  $("#logout-button").classList.toggle("hidden", !authenticated);
  $("#session-name").textContent = authenticated ? "Signed in" : "Guest session";
  $("#session-role").textContent = authenticated ? `${getTokenRole()} account` : "Sign in to manage records";
  $("#avatar-button").textContent = authenticated ? getTokenRole().charAt(0).toUpperCase() : "G";
  $("#avatar-button").title = authenticated ? `${getTokenRole()} account` : "Account";
  $(".status-dot").style.background = authenticated ? "#19a36f" : "#9db0bd";
}

function setAuthMode(mode) {
  state.authMode = mode;
  $$(".segmented button").forEach((button) => button.classList.toggle("active", button.dataset.authMode === mode));
  $("#role-field").classList.toggle("hidden", mode !== "register");
  $("#auth-title").textContent = mode === "login" ? "Welcome back" : "Create account";
  $("#auth-subtitle").textContent = mode === "login" ? "Sign in to manage healthcare records." : "Register to access MediTrack.";
  $("#auth-submit").textContent = mode === "login" ? "Login" : "Register";
  $("#auth-form").querySelector('[name="Password"]').autocomplete = mode === "login" ? "current-password" : "new-password";
}

async function handleAuth(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = $("#auth-submit");
  submit.disabled = true;
  submit.textContent = "Please wait...";

  const values = Object.fromEntries(new FormData(form));
  const endpoint = state.authMode === "login" ? "/api/Auth/login" : "/api/Auth/register";
  const payload = state.authMode === "login"
    ? { Email: values.Email, Password: values.Password }
    : { Email: values.Email, Password: values.Password, Role: values.Role };

  try {
    const data = await apiRequest(endpoint, { method: "POST", body: JSON.stringify(payload) });
    if (state.authMode === "login") {
      localStorage.setItem(TOKEN_KEY, data.token);
      updateAuthUI();
      closeModal("auth-modal");
      toast("Login successful");
      await refreshDashboard();
    } else {
      setAuthMode("login");
      toast("Registration successful. Please login.");
    }
  } catch (error) {
    toast(error.message, "error");
  } finally {
    submit.disabled = false;
    submit.textContent = state.authMode === "login" ? "Login" : "Register";
  }
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  updateAuthUI();
  toast("Logged out");
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}

function renderDoctors(doctors) {
  const query = $("#doctor-search").value.toLowerCase();
  const filtered = doctors.filter((doctor) =>
    `${doctor.name || doctor.Name} ${doctor.specialization || doctor.Specialization}`.toLowerCase().includes(query)
  );
  const body = $("#doctor-table-body");
  body.innerHTML = filtered.map((doctor) => {
    const id = doctor.id ?? doctor.Id;
    const name = doctor.name ?? doctor.Name;
    const specialization = doctor.specialization ?? doctor.Specialization;
    return `<tr><td>#${id}</td><td><strong>${escapeHtml(name)}</strong></td><td><span class="tag">${escapeHtml(specialization)}</span></td><td><div class="row-actions"><button class="icon-button danger" data-delete-doctor="${id}" title="Delete doctor">Delete</button></div></td></tr>`;
  }).join("");
  $("#doctor-count-label").textContent = `${filtered.length} record${filtered.length === 1 ? "" : "s"}`;
  $("#doctor-empty").classList.toggle("hidden", filtered.length > 0);
}

function renderPatients(patients) {
  const query = $("#patient-search").value.toLowerCase();
  const filtered = patients.filter((patient) =>
    `${patient.name || patient.Name} ${patient.phone || patient.Phone}`.toLowerCase().includes(query)
  );
  const body = $("#patient-table-body");
  body.innerHTML = filtered.map((patient) => {
    const id = patient.id ?? patient.Id;
    const name = patient.name ?? patient.Name;
    const phone = patient.phone ?? patient.Phone;
    const age = patient.age ?? patient.Age;
    const appointments = patient.appointmentCount ?? patient.AppointmentCount ?? 0;
    return `<tr><td>#${id}</td><td><strong>${escapeHtml(name)}</strong></td><td>${escapeHtml(phone)}</td><td>${age}</td><td>${appointments}</td><td><div class="row-actions"><button class="icon-button" data-edit-patient="${id}" title="Edit patient">Edit</button><button class="icon-button danger" data-delete-patient="${id}" title="Delete patient">Delete</button></div></td></tr>`;
  }).join("");
  $("#patient-count-label").textContent = `${filtered.length} record${filtered.length === 1 ? "" : "s"}`;
  $("#patient-empty").classList.toggle("hidden", filtered.length > 0);
}

async function loadDoctors() {
  setLoading("doctor", true);
  try {
    state.doctors = await apiRequest("/api/Doctors");
    renderDoctors(state.doctors);
  } catch (error) {
    toast(error.message, "error");
  } finally {
    setLoading("doctor", false);
  }
}

async function loadPatients() {
  setLoading("patient", true);
  try {
    state.patients = await apiRequest("/api/Patients");
    renderPatients(state.patients);
  } catch (error) {
    toast(error.message, "error");
  } finally {
    setLoading("patient", false);
  }
}

async function refreshDashboard() {
  try {
    const [doctors, patients] = await Promise.all([
      apiRequest("/api/Doctors"),
      getToken() ? apiRequest("/api/Patients") : Promise.resolve([])
    ]);
    state.doctors = doctors;
    state.patients = patients;
    $("#doctor-count").textContent = doctors.length;
    $("#patient-count").textContent = patients.length;
    $("#appointment-count").textContent = patients.reduce((total, patient) =>
      total + (patient.appointmentCount ?? patient.AppointmentCount ?? 0), 0);
  } catch (error) {
    toast(error.message, "error");
  }
}

async function handleDoctorSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  const payload = { Name: values.Name, Specialization: values.Specialization };
  try {
    await apiRequest("/api/Doctors", { method: "POST", body: JSON.stringify(payload) });
    closeModal("doctor-modal");
    form.reset();
    toast("Doctor added");
    await loadDoctors();
    await refreshDashboard();
  } catch (error) {
    toast(error.message, "error");
  }
}

async function handlePatientSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  const payload = { Name: values.Name, Phone: values.Phone, Age: Number(values.Age) };
  const id = values.Id;
  try {
    if (id) {
      await apiRequest(`/api/Patients/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      toast("Patient updated");
    } else {
      await apiRequest("/api/Patients", { method: "POST", body: JSON.stringify(payload) });
      toast("Patient added");
    }
    closeModal("patient-modal");
    form.reset();
    state.editingPatientId = null;
    await loadPatients();
    await refreshDashboard();
  } catch (error) {
    toast(error.message, "error");
  }
}

function openPatientModal(patient = null) {
  const form = $("#patient-form");
  form.reset();
  state.editingPatientId = patient ? (patient.id ?? patient.Id) : null;
  form.elements.Id.value = state.editingPatientId || "";
  form.elements.Name.value = patient ? (patient.name ?? patient.Name) : "";
  form.elements.Phone.value = patient ? (patient.phone ?? patient.Phone) : "";
  form.elements.Age.value = patient ? (patient.age ?? patient.Age) : "";
  $("#patient-modal-title").textContent = patient ? "Edit patient" : "Add patient";
  showModal("patient-modal");
}

async function deleteDoctor(id) {
  if (!confirm("Delete this doctor? This action cannot be undone.")) return;
  try {
    await apiRequest(`/api/Doctors/${id}`, { method: "DELETE" });
    toast("Doctor deleted");
    await loadDoctors();
    await refreshDashboard();
  } catch (error) {
    toast(error.message, "error");
  }
}

async function deletePatient(id) {
  if (!confirm("Delete this patient? This action cannot be undone.")) return;
  try {
    await apiRequest(`/api/Patients/${id}`, { method: "DELETE" });
    toast("Patient deleted");
    await loadPatients();
    await refreshDashboard();
  } catch (error) {
    toast(error.message, "error");
  }
}

function bindEvents() {
  $$(".nav-item").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.view)));
  $$("[data-go]").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.go)));
  $("#menu-button").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#auth-button").addEventListener("click", () => showModal("auth-modal"));
  $("#avatar-button").addEventListener("click", () => getToken() ? toast(`${getTokenRole()} account`) : showModal("auth-modal"));
  $("#logout-button").addEventListener("click", logout);
  $("#auth-form").addEventListener("submit", handleAuth);
  $$(".segmented button").forEach((button) => button.addEventListener("click", () => setAuthMode(button.dataset.authMode)));
  $$("[data-close]").forEach((button) => button.addEventListener("click", () => closeModal(button.dataset.close)));
  $("#add-doctor-button").addEventListener("click", () => showModal("doctor-modal"));
  $("#add-patient-button").addEventListener("click", () => openPatientModal());
  $("#doctor-form").addEventListener("submit", handleDoctorSubmit);
  $("#patient-form").addEventListener("submit", handlePatientSubmit);
  $("#doctor-search").addEventListener("input", () => renderDoctors(state.doctors));
  $("#patient-search").addEventListener("input", () => renderPatients(state.patients));

  document.addEventListener("click", (event) => {
    const deleteDoctorButton = event.target.closest("[data-delete-doctor]");
    const deletePatientButton = event.target.closest("[data-delete-patient]");
    const editPatientButton = event.target.closest("[data-edit-patient]");
    if (deleteDoctorButton) deleteDoctor(deleteDoctorButton.dataset.deleteDoctor);
    if (deletePatientButton) deletePatient(deletePatientButton.dataset.deletePatient);
    if (editPatientButton) {
      const patient = state.patients.find((item) => String(item.id ?? item.Id) === editPatientButton.dataset.editPatient);
      if (patient) openPatientModal(patient);
    }
  });

  $$(".modal-backdrop").forEach((backdrop) => backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeModal(backdrop.id);
  }));
}

bindEvents();
updateAuthUI();
setAuthMode("login");
refreshDashboard();
