// ── State ───────────────────────────────────────────────────
let currentUser = null;
const ACADEMIC_OPTIONS = {
  student: [
    'Bachelor of IT (Hons)',
    'Bachelor of CS (Hons)',
    'Bachelor of SE (Hons)',
    'Foundation & Fundamental Computing'
  ],
  lecturer: [
    'Faculty of Computing',
    'Faculty of Engineering',
    'Faculty of Business',
    'Faculty of Multimedia'
  ],
  admin: [
    'Administration Office',
    'Student Affairs',
    'Academic Management'
  ]
};

const NAV = {
  student: [
    { tab: 'home',    icon: 'ti-home',           label: 'Home' },
    { tab: 'events',  icon: 'ti-calendar-event', label: 'Events' },
    { tab: 'profile', icon: 'ti-user',           label: 'Profile' }
  ],
  lecturer: [
    { tab: 'lect-home',    icon: 'ti-dashboard',      label: 'Dashboard' },
    { tab: 'approvals',    icon: 'ti-checkbox',       label: 'Approvals' },
    { tab: 'lect-events',  icon: 'ti-calendar',       label: 'My Events' },
    { tab: 'profile',      icon: 'ti-user',           label: 'Profile' }
  ],
  admin: [
    { tab: 'admin-home',     icon: 'ti-dashboard',    label: 'Dashboard' },
    { tab: 'registrations',  icon: 'ti-clipboard-list', label: 'Registrations' },
    { tab: 'manage-events',  icon: 'ti-calendar-plus', label: 'Manage Events' },
    { tab: 'users',          icon: 'ti-users',        label: 'Users' },
    { tab: 'profile',        icon: 'ti-user',         label: 'Profile' }
  ]
};

// ── Helpers ─────────────────────────────────────────────────
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
}

function showAlert(id, type, message) {
  const el = document.getElementById(id);
  el.className = 'alert ' + type;
  el.innerHTML = message;
  el.classList.remove('hidden');
}
function hideAlert(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

async function parseJsonResponse(res) {
  try {
    return await res.json();
  } catch (_) {
    return null;
  }
}

function initials(name) {
  return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function roleLabel(role) {
  if (role === 'student')  return 'Club Member';
  if (role === 'lecturer') return 'Club Advisor';
  return 'Administrator';
}

function setSelectOptions(selectId, options, selectedValue) {
  const select = document.getElementById(selectId);
  if (!select) return;
  select.innerHTML = '';
  options.forEach(optionValue => {
    const option = document.createElement('option');
    option.value = optionValue;
    option.textContent = optionValue;
    select.appendChild(option);
  });
  if (selectedValue && !options.includes(selectedValue)) {
    const option = document.createElement('option');
    option.value = selectedValue;
    option.textContent = selectedValue;
    select.appendChild(option);
  }
}

function applyAcademicFieldByRole(user) {
  const isLecturer = user.role === 'lecturer';
  const isAdmin = user.role === 'admin';
  let label = 'Programme';
  if (isLecturer) label = 'Faculty';
  if (isAdmin) label = 'Department';
  const viewLabel = document.getElementById('pv-academic-label');
  const editLabel = document.getElementById('edit-academic-label');
  if (viewLabel) viewLabel.textContent = label;
  if (editLabel) editLabel.textContent = label;
  let options = ACADEMIC_OPTIONS.student;
  if (isLecturer) options = ACADEMIC_OPTIONS.lecturer;
  if (isAdmin) options = ACADEMIC_OPTIONS.admin;
  setSelectOptions('edit-programme', options, user.programme);
}

function defaultTab(role) {
  if (role === 'lecturer') return 'lect-home';
  if (role === 'admin')    return 'admin-home';
  return 'home';
}

function renderSidebar(role) {
  const items = NAV[role] || NAV.student;
  document.getElementById('main-sidebar').innerHTML = items.map((item, i) =>
    `<a class="nav-link${i === 0 ? ' active' : ''}" data-tab="${item.tab}" onclick="switchTab('${item.tab}', this)">
      <i class="ti ${item.icon}"></i> ${item.label}
    </a>`
  ).join('');
}

function showRoleTabs(role) {
  document.querySelectorAll('.tab').forEach(t => {
    const roles = (t.dataset.roles || '').split(' ');
    const visible = roles.includes(role);
    t.classList.toggle('hidden', !visible);
    t.classList.remove('active');
  });
  switchTabByName(defaultTab(role));
}

// ── Register ────────────────────────────────────────────────
async function doRegister() {
  hideAlert('register-alert');
  const data = {
    name:            document.getElementById('reg-name').value.trim(),
    studentId:       document.getElementById('reg-id').value.trim(),
    email:           document.getElementById('reg-email').value.trim(),
    phone:           document.getElementById('reg-phone').value.trim(),
    programme:       document.getElementById('reg-programme').value,
    password:        document.getElementById('reg-pass').value,
    confirmPassword: document.getElementById('reg-pass2').value
  };
  const res  = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const json = await res.json();
  if (json.success) {
    showAlert('register-alert', 'success', '✓ ' + json.message);
    ['reg-name','reg-id','reg-email','reg-phone','reg-pass','reg-pass2'].forEach(id => document.getElementById(id).value = '');
    setTimeout(() => showPage('login'), 2000);
  } else {
    showAlert('register-alert', 'error', '✕ ' + json.message);
  }
}

// ── Login / Logout ──────────────────────────────────────────
async function doLogin() {
  hideAlert('login-alert');
  const data = {
    userId:   document.getElementById('login-id').value.trim(),
    password: document.getElementById('login-pass').value
  };
  const res  = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const json = await res.json();
  if (json.success) {
    loadDashboard(json.user, { resetTabs: true });
    showPage('dashboard');
  } else {
    showAlert('login-alert', 'error', '✕ ' + json.message);
  }
}

async function doLogout() {
  await fetch('/api/logout', { method: 'POST' });
  currentUser = null;
  document.getElementById('login-id').value   = '';
  document.getElementById('login-pass').value = '';
  showPage('login');
  if (document.getElementById('step1')) goStep(1);
}

// ── Load dashboard ──────────────────────────────────────────
function loadDashboard(user, options = {}) {
  currentUser = user;
  const ini = initials(user.name);
  const label = roleLabel(user.role);
  applyAcademicFieldByRole(user);

  renderSidebar(user.role);
  if (options.resetTabs) showRoleTabs(user.role);

  document.getElementById('top-name').textContent   = user.name;
  document.getElementById('top-avatar').textContent = ini;
  const topRole = document.getElementById('top-role');
  topRole.textContent = label;
  topRole.className = 'role-badge role-' + user.role;

  // Profile (shared)
  document.getElementById('prof-avatar').textContent = ini;
  document.getElementById('prof-name').textContent = user.name;
  document.getElementById('prof-id').textContent     = user.id;
  const profRole = document.getElementById('prof-role');
  profRole.textContent = label;
  profRole.className   = 'role-badge role-' + user.role;
  document.getElementById('pv-name').textContent       = user.name;
  document.getElementById('pv-id').textContent         = user.id;
  document.getElementById('pv-email').textContent      = user.email;
  document.getElementById('pv-phone').textContent      = user.phone;
  document.getElementById('pv-programme').textContent  = user.programme;
  document.getElementById('pv-clubrole').textContent   = user.clubRole;
  document.getElementById('edit-name').value      = user.name;
  document.getElementById('edit-email').value     = user.email;
  document.getElementById('edit-phone').value     = user.phone;
  document.getElementById('edit-programme').value = user.programme;
  cancelEdit();

  if (user.role === 'student')  loadStudentDashboard(user, label);
  if (user.role === 'lecturer') loadLecturerDashboard(user, label);
  if (user.role === 'admin')    loadAdminDashboard(user, label);
}

function eventFeeLabel(fee) {
  return Number(fee) === 0 ? 'Free' : `RM ${fee}`;
}

function eventStatusLabel(status) {
  if (status === 'limited') return { text: 'Limited', pill: 'yellow' };
  if (status === 'open') return { text: 'Open', pill: 'green' };
  return { text: status, pill: 'gray' };
}

function registrationStatusLabel(status) {
  if (status === 'pending')  return { text: 'Pending',  pill: 'yellow' };
  if (status === 'approved') return { text: 'Approved', pill: 'green' };
  if (status === 'rejected') return { text: 'Rejected', pill: 'red' };
  return { text: status, pill: 'gray' };
}

async function fetchStudentStats() {
  const res = await fetch('/api/student/stats');
  return res.ok ? await res.json() : {};
}

function renderStudentRegistrations(registrations) {
  const el = document.getElementById('student-my-registrations');
  if (!el) return;
  if (!registrations.length) {
    el.innerHTML = '<div class="empty-msg">No registrations yet. Register for an event to see it here.</div>';
    return;
  }
  const sorted = [...registrations].sort((a, b) => (a.submittedAt || '').localeCompare(b.submittedAt || ''));
  el.innerHTML = sorted.map(r => {
    const st = registrationStatusLabel(r.status);
    return `
    <div class="list-row">
      <div>
        <strong>${r.eventName}</strong><br>
        <small>${r.eventCode} · ${r.submittedAt || ''}</small>
      </div>
      <span class="pill ${st.pill}">${st.text}</span>
    </div>`;
  }).join('');
}

function renderStudentHomeEvents(events) {
  const el = document.getElementById('student-home-events');
  if (!el) return;
  if (!events.length) {
    el.innerHTML = '<div class="empty-msg">No upcoming events right now.</div>';
    return;
  }
  el.innerHTML = events.map(e => {
    const st = eventStatusLabel(e.status);
    return `
    <div class="list-row">
      <div>
        <strong>${e.name}</strong><br>
        <small>${e.code} · ${e.date}</small>
      </div>
      <span class="pill ${st.pill}">${st.text}</span>
    </div>`;
  }).join('');
}

function renderStudentRegistrationEvents(events) {
  const el = document.getElementById('student-events-list');
  if (!el) return;
  if (!events.length) {
    el.innerHTML = '<div class="empty-msg">No events available for registration.</div>';
    return;
  }
  el.innerHTML = events.map(e => {
    const st = eventStatusLabel(e.status);
    return `
    <div class="list-row">
      <div>
        <strong>${e.name}</strong><br>
        <small>${e.code} · ${e.date} · ${eventFeeLabel(e.fee)}</small>
      </div>
      <div class="row-actions">
        <span class="pill ${st.pill}">${st.text}</span>
        <button class="btn btn-primary btn-sm" onclick='selectEvent(${JSON.stringify(e.name)}, ${JSON.stringify(e.code)})'>Register</button>
      </div>
    </div>`;
  }).join('');
}

async function refreshStudentEvents() {
  const data = await fetchStudentStats();
  const pending = document.getElementById('m-pending');
  const upcoming = document.getElementById('m-upcoming');
  const attended = document.getElementById('m-attended');
  if (pending) pending.textContent = data.pending ?? 0;
  if (upcoming) upcoming.textContent = data.upcomingEvents ?? 0;
  if (attended) attended.textContent = data.attended ?? 0;
  renderStudentHomeEvents(data.eventsList || []);
  renderStudentRegistrationEvents(data.eventsList || []);
   renderStudentRegistrations(data.registrations || []);
}

async function loadStudentDashboard(user, label) {
  document.getElementById('dash-name').textContent = user.name.split(' ')[0];
  document.getElementById('dash-sub').textContent =
    label + ' · ' + user.id + ' · Last login: Today, 09:14 AM';
  await refreshStudentEvents();
}

async function loadLecturerDashboard(user, label) {
  document.getElementById('lect-dash-sub').textContent =
    label + ' · ' + user.id + ' · Overview of your assigned events';

  const res  = await fetch('/api/lecturer/stats');
  const data = res.ok ? await res.json() : {};
  document.getElementById('lect-m-pending').textContent  = data.pending  ?? 0;
  document.getElementById('lect-m-events').textContent   = data.events   ?? 0;
  document.getElementById('lect-m-students').textContent = data.students ?? 0;

  renderLecturerEvents(data.eventsList || []);
  renderApprovalsList('lect-approvals-list', data.registrations || [], 'lect-approvals-alert');
  renderLecturerEventDetails(data.eventsList || [], data.registrations || []);
}

async function loadAdminDashboard(user, label) {
  document.getElementById('admin-dash-sub').textContent =
    label + ' · ' + user.id + ' · Club portal overview';

  const data = await fetchAdminStats();
  document.getElementById('admin-m-users').textContent    = data.users    ?? 0;
  document.getElementById('admin-m-events').textContent   = data.events   ?? 0;
  document.getElementById('admin-m-pending').textContent  = data.pending  ?? 0;
  document.getElementById('admin-m-members').textContent  = data.members  ?? 0;

  renderActivityList(data.activity || []);
  renderApprovalsList('admin-reg-list', data.registrations || [], 'admin-reg-alert', true);
  renderAdminEvents(data.eventsList || []);
  renderUsersTable(data.usersList || []);
  populateEventAdvisorOptions(data.usersList || []);
}

async function fetchAdminStats() {
  const res = await fetch('/api/admin/stats');
  return res.ok ? await res.json() : {};
}

async function refreshAdminEvents() {
  const data = await fetchAdminStats();
  renderAdminEvents(data.eventsList || []);
  const eventsMetric = document.getElementById('admin-m-events');
  if (eventsMetric) eventsMetric.textContent = data.events ?? 0;
}

async function refreshAdminUsers() {
  const data = await fetchAdminStats();
  renderUsersTable(data.usersList || []);
  populateEventAdvisorOptions(data.usersList || []);
  const usersMetric = document.getElementById('admin-m-users');
  const membersMetric = document.getElementById('admin-m-members');
  if (usersMetric) usersMetric.textContent = data.users ?? 0;
  if (membersMetric) membersMetric.textContent = data.members ?? 0;
}

function populateEventAdvisorOptions(users) {
  const select = document.getElementById('new-event-advisor');
  if (!select) return;
  const lecturers = users.filter(u => u.role === 'lecturer');
  if (!lecturers.length) {
    select.innerHTML = '<option value="">No lecturer available</option>';
    select.disabled = true;
    return;
  }
  const previous = select.value;
  select.disabled = false;
  select.innerHTML = lecturers
    .map(l => `<option value="${l.id}">${l.name} (${l.id})</option>`)
    .join('');
  const stillExists = lecturers.some(l => l.id === previous);
  if (stillExists) select.value = previous;
}

function renderLecturerEvents(events) {
  const el = document.getElementById('lect-event-list');
  if (!events.length) {
    el.innerHTML = '<div class="empty-msg">No events assigned yet.</div>';
    return;
  }
  el.innerHTML = events.map(e => `
    <div class="list-row">
      <div>
        <strong>${e.name}</strong><br>
        <small>${e.code} · ${e.date} · ${e.registered} registered</small>
      </div>
      <span class="pill ${e.status === 'open' ? 'green' : 'gray'}">${e.status}</span>
    </div>`).join('');
}

function renderLecturerEventDetails(events, registrations) {
  const el = document.getElementById('lect-events-detail');
  if (!events.length) {
    el.innerHTML = '<div class="empty-msg">No events assigned.</div>';
    return;
  }
  el.innerHTML = events.map(e => {
    const attendees = registrations.filter(r => r.eventCode === e.code && r.status === 'approved');
    const pending   = registrations.filter(r => r.eventCode === e.code && r.status === 'pending');
    return `
      <div class="list-row" style="flex-direction:column;align-items:flex-start">
        <div style="width:100%;display:flex;justify-content:space-between;align-items:center">
          <div>
            <strong>${e.name}</strong><br>
            <small>${e.code} · ${e.date} · Fee: RM ${e.fee}</small>
          </div>
          <span class="pill green">${attendees.length} approved</span>
        </div>
        ${pending.length ? `<small style="color:#a16207;margin-top:6px">${pending.length} pending approval</small>` : ''}
        ${attendees.length ? attendees.map(a =>
          `<div class="list-row" style="padding:6px 0"><small>${a.studentName} (${a.studentId})</small><span class="pill green">Approved</span></div>`
        ).join('') : '<small style="color:#94a3b8;margin-top:6px">No approved attendees yet</small>'}
      </div>`;
  }).join('');
}

function renderActivityList(items) {
  const el = document.getElementById('admin-activity-list');
  if (!items.length) {
    el.innerHTML = '<div class="empty-msg">No recent activity.</div>';
    return;
  }
  el.innerHTML = items.map(a => `
    <div class="list-row">
      <div><strong>${a.text}</strong><br><small>${a.time}</small></div>
      <span class="pill ${a.type}">${a.badge}</span>
    </div>`).join('');
}

function renderAdminEvents(events) {
  const el = document.getElementById('admin-events-list');
  if (!events.length) {
    el.innerHTML = '<div class="empty-msg">No events yet.</div>';
    return;
  }
  el.innerHTML = events.map(e => `
    <div class="list-row">
      <div>
        <strong>${e.name}</strong><br>
        <small>${e.code} · ${e.date} · RM ${e.fee} · Advisor: ${e.advisorName}</small>
      </div>
      <div class="row-actions">
        <span class="pill ${e.status === 'open' ? 'green' : 'gray'}">${e.status}</span>
        <button class="btn btn-danger btn-sm" onclick="deleteEvent('${e.code}')"><i class="ti ti-trash"></i></button>
      </div>
    </div>`).join('');
}

function renderUsersTable(users) {
  const tbody = document.getElementById('users-tbody');
  tbody.innerHTML = users.map(u => `
    <tr>
      <td>${u.id}</td>
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td><span class="role-badge role-${u.role}">${roleLabel(u.role)}</span></td>
      <td>${u.clubRole}</td>
      <td>
        <button class="btn btn-danger btn-sm" onclick="deleteUser('${u.id}')">
          <i class="ti ti-trash"></i> Delete
        </button>
      </td>
    </tr>`).join('');
}

function onAdminUserRoleChange() {
  const role = document.getElementById('new-user-role')?.value || 'student';
  const isLecturer = role === 'lecturer';
  const label = document.getElementById('new-user-academic-label');
  if (label) label.textContent = isLecturer ? 'Faculty' : 'Programme';
  const options = isLecturer ? ACADEMIC_OPTIONS.lecturer : ACADEMIC_OPTIONS.student;
  setSelectOptions('new-user-programme', options, options[0]);
}

async function createUser() {
  hideAlert('admin-user-alert');
  const data = {
    id: document.getElementById('new-user-id').value.trim(),
    name: document.getElementById('new-user-name').value.trim(),
    email: document.getElementById('new-user-email').value.trim(),
    phone: document.getElementById('new-user-phone').value.trim(),
    role: document.getElementById('new-user-role').value,
    programme: document.getElementById('new-user-programme').value,
    password: document.getElementById('new-user-password').value
  };
  if (!data.id || !data.name || !data.email || !data.phone || !data.role || !data.programme || !data.password) {
    showAlert('admin-user-alert', 'error', '✕ Please fill in all user fields.');
    return;
  }
  try {
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await parseJsonResponse(res);
    if (!json) {
      showAlert('admin-user-alert', 'error', '✕ Server needs a restart. Stop the old server, then run server.js again.');
      return;
    }
    if (!res.ok || !json.success) {
      showAlert('admin-user-alert', 'error', '✕ ' + (json.message || 'Failed to add user. Make sure you are logged in as admin.'));
      return;
    }
    showAlert('admin-user-alert', 'success', '✓ User added successfully.');
    ['new-user-id', 'new-user-name', 'new-user-email', 'new-user-phone', 'new-user-password']
      .forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('new-user-role').value = 'student';
    onAdminUserRoleChange();
    await refreshAdminUsers();
  } catch (_) {
    showAlert('admin-user-alert', 'error', '✕ Could not reach server. Please restart the app and try again.');
  }
}

async function deleteUser(userId) {
  if (!confirm(`Delete user ${userId}?`)) return;
  hideAlert('admin-user-alert');
  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
    const json = await parseJsonResponse(res);
    if (!json) {
      showAlert('admin-user-alert', 'error', '✕ Server needs a restart. Stop the old server, then run server.js again.');
      return;
    }
    if (!res.ok || !json.success) {
      showAlert('admin-user-alert', 'error', '✕ ' + (json.message || 'Failed to delete user.'));
      return;
    }
    showAlert('admin-user-alert', 'success', '✓ User deleted.');
    await refreshAdminUsers();
  } catch (_) {
    showAlert('admin-user-alert', 'error', '✕ Could not reach server.');
  }
}

function renderApprovalsList(containerId, regs, alertId, isAdmin) {
  const el = document.getElementById(containerId);
  const pending = regs.filter(r => r.status === 'pending');
  if (!pending.length) {
    el.innerHTML = '<div class="empty-msg">No pending registrations.</div>';
    return;
  }
  el.innerHTML = pending.map(r => `
    <div class="list-row">
      <div>
        <strong>${r.studentName}</strong><br>
        <small>${r.studentId} · ${r.eventName} (${r.eventCode}) · ${r.submittedAt}</small>
      </div>
      <div class="row-actions">
        <button class="btn btn-primary btn-sm" onclick="approveReg('${r.id}','${alertId}',${!!isAdmin})">
          <i class="ti ti-check"></i> Approve
        </button>
        <button class="btn btn-danger btn-sm" onclick="rejectReg('${r.id}','${alertId}',${!!isAdmin})">
          <i class="ti ti-x"></i> Reject
        </button>
      </div>
    </div>`).join('');
}

async function approveReg(id, alertId, isAdmin) {
  const res  = await fetch(`/api/registrations/${id}/approve`, { method: 'POST' });
  const json = await res.json();
  if (json.success) {
    showAlert(alertId, 'success', '✓ Registration approved.');
    if (currentUser) loadDashboard(currentUser);
  } else {
    showAlert(alertId, 'error', '✕ ' + (json.message || 'Failed to approve.'));
  }
}

async function rejectReg(id, alertId, isAdmin) {
  const res  = await fetch(`/api/registrations/${id}/reject`, { method: 'POST' });
  const json = await res.json();
  if (json.success) {
    showAlert(alertId, 'success', '✓ Registration rejected.');
    if (currentUser) loadDashboard(currentUser);
  } else {
    showAlert(alertId, 'error', '✕ ' + (json.message || 'Failed to reject.'));
  }
}

async function createEvent() {
  hideAlert('admin-event-alert');
  const data = {
    name: document.getElementById('new-event-name').value.trim(),
    code: document.getElementById('new-event-code').value.trim(),
    date: document.getElementById('new-event-date').value.trim(),
    fee:  document.getElementById('new-event-fee').value,
    advisorId: document.getElementById('new-event-advisor').value
  };
  if (!data.name || !data.code || !data.date || !data.advisorId) {
    showAlert('admin-event-alert', 'error', '✕ Please fill in event name, code, date, and advisor.');
    return;
  }
  try {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await parseJsonResponse(res);
    if (!json) {
      showAlert('admin-event-alert', 'error', '✕ Server needs a restart. Stop the old server, then run server.js again.');
      return;
    }
    if (!res.ok || !json.success) {
      showAlert('admin-event-alert', 'error', '✕ ' + (json.message || 'Failed to create event. Make sure you are logged in as admin.'));
      return;
    }
    showAlert('admin-event-alert', 'success', '✓ Event created.');
    ['new-event-name', 'new-event-code', 'new-event-date'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('new-event-fee').value = '0';
    await refreshAdminEvents();
  } catch (_) {
    showAlert('admin-event-alert', 'error', '✕ Could not reach server. Please restart the app and try again.');
  }
}

async function deleteEvent(code) {
  if (!confirm('Delete this event?')) return;
  hideAlert('admin-event-alert');
  try {
    const res = await fetch(`/api/events/${encodeURIComponent(code)}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) {
      showAlert('admin-event-alert', 'error', '✕ ' + (json.message || 'Failed to delete.'));
      return;
    }
    showAlert('admin-event-alert', 'success', '✓ Event deleted.');
    await refreshAdminEvents();
  } catch (_) {
    showAlert('admin-event-alert', 'error', '✕ Could not reach server.');
  }
}

// ── Tab switching ───────────────────────────────────────────
function switchTab(name, el) {
  document.querySelectorAll('.nav-link').forEach(n => n.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('.tab').forEach(t => {
    const roles = (t.dataset.roles || '').split(' ');
    if (!currentUser || !roles.includes(currentUser.role)) return;
    const isActive = t.id === 'tab-' + name;
    t.classList.toggle('active', isActive);
    t.classList.toggle('hidden', !isActive);
  });
  if (currentUser?.role === 'admin') {
    if (name === 'manage-events') refreshAdminEvents();
    if (name === 'users') refreshAdminUsers();
  }
  if (currentUser?.role === 'student') {
    if (name === 'home' || name === 'events') refreshStudentEvents();
  }
}

function switchTabByName(name) {
  const link = document.querySelector(`.nav-link[data-tab="${name}"]`);
  if (link) switchTab(name, link);
}

// ── Profile ─────────────────────────────────────────────────
function editProfile() {
  document.getElementById('profile-view').classList.add('hidden');
  document.getElementById('profile-edit').classList.remove('hidden');
}
function cancelEdit() {
  document.getElementById('profile-view').classList.remove('hidden');
  document.getElementById('profile-edit').classList.add('hidden');
  hideAlert('edit-alert');
}

async function saveProfile() {
  const data = {
    name:      document.getElementById('edit-name').value.trim(),
    email:     document.getElementById('edit-email').value.trim(),
    phone:     document.getElementById('edit-phone').value.trim(),
    programme: document.getElementById('edit-programme').value
  };
  const res  = await fetch('/api/profile/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const json = await res.json();
  if (json.success) { loadDashboard(json.user); cancelEdit(); }
  else showAlert('edit-alert', 'error', '✕ ' + (json.message || 'Failed to save changes.'));
}

// ── Student event registration ────────────────────────────────
function selectEvent(name, code) {
  document.getElementById('sel-event-name').textContent = name;
  document.getElementById('sel-event-code').textContent = code;
  goStep(2);
}

function goStep(n) {
  if (!document.getElementById('step1')) return;
  document.getElementById('step1').classList.toggle('hidden', n !== 1);
  document.getElementById('step2').classList.toggle('hidden', n !== 2);
  document.getElementById('step3').classList.toggle('hidden', n !== 3);
  [1, 2, 3].forEach(i => {
    const el = document.getElementById('step-indicator-' + i);
    if (!el) return;
    el.classList.remove('active', 'done');
    if (i < n) el.classList.add('done');
    else if (i === n) el.classList.add('active');
  });
  if (n === 3) {
    document.getElementById('reg-success').classList.add('hidden');
    document.getElementById('agree').checked = false;
  }
}

async function submitReg() {
  if (!document.getElementById('agree').checked) {
    alert('Please agree to the terms before submitting.');
    return;
  }
  const data = {
    eventCode: document.getElementById('sel-event-code').textContent
  };
  const res  = await fetch('/api/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const json = await res.json();
  if (json.success) {
    document.getElementById('reg-success').classList.remove('hidden');
    await refreshStudentEvents();
  } else {
    alert(json.message || 'Registration failed.');
  }
}

// ── Password modal ──────────────────────────────────────────
function openModal() {
  document.getElementById('modal-overlay').classList.remove('hidden');
  hideAlert('modal-alert');
  ['m-curr', 'm-new', 'm-new2'].forEach(id => { document.getElementById(id).value = ''; });
}
function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}
async function submitPasswordChange() {
  hideAlert('modal-alert');
  const data = {
    currentPassword: document.getElementById('m-curr').value,
    newPassword:     document.getElementById('m-new').value,
    confirmPassword: document.getElementById('m-new2').value
  };
  const res  = await fetch('/api/profile/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const json = await res.json();
  if (json.success) {
    showAlert('modal-alert', 'success', '✓ ' + json.message);
    setTimeout(closeModal, 1500);
  } else {
    showAlert('modal-alert', 'error', '✕ ' + (json.message || 'Failed to change password.'));
  }
}

// ── On load ─────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', async () => {
  onAdminUserRoleChange();
  try {
    const res  = await fetch('/api/me');
    if (!res.ok) return;
    const json = await res.json();
    if (json.user) {
      loadDashboard(json.user, { resetTabs: true });
      showPage('dashboard');
    }
  } catch (_) {}
});
