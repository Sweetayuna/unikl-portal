const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = 3000;

// User data stored in memory
const users = [
  { id: '52213000001', password: 'password123', role: 'student',  name: 'Ahmad Bin Ali',       email: 'ahmad@student.unikl.edu.my', phone: '+60 10-123 4567', programme: 'Bachelor of IT (Hons)', clubRole: 'General Member' },
  { id: '52213000002', password: 'password123', role: 'student',  name: 'Siti Nurhaliza',      email: 'siti@student.unikl.edu.my',  phone: '+60 11-987 6543', programme: 'Bachelor of CS (Hons)', clubRole: 'General Member' },
  { id: 'LEC00235',    password: 'password123', role: 'lecturer', name: 'Ts. Inurina Ibrahim',  email: 'inurina@unikl.edu.my',       phone: '+60 11-234 5678', programme: 'Faculty of Computing', clubRole: 'Club Advisor' },
  { id: '52222224004', password: 'password123', role: 'admin',    name: 'Nuratiqah Arjuna',     email: 'arjuna@unikl.edu.my',        phone: '+60 12-222 4004', programme: 'Administration Office', clubRole: 'System Administrator' }
];

const events = [
  { code: 'EVT-2026-001', name: 'Tech Talk: AI in Education',       date: '15 Jun 2026', fee: 0,  status: 'open', advisorId: 'LEC00235' },
  { code: 'EVT-2026-002', name: 'Annual Club Dinner',               date: '28 Jun 2026', fee: 35, status: 'open', advisorId: 'LEC00235' },
  { code: 'EVT-2026-003', name: 'Programming Hackathon 2026',       date: '5 Jul 2026',  fee: 0,  status: 'open', advisorId: 'LEC00235' }
];

let registrations = [
  { id: 'REG001', eventCode: 'EVT-2026-001', eventName: 'Tech Talk: AI in Education', studentId: '52213000002', studentName: 'Siti Nurhaliza', status: 'pending', submittedAt: '24 May 2026' },
  { id: 'REG002', eventCode: 'EVT-2026-002', eventName: 'Annual Club Dinner',         studentId: '52213000001', studentName: 'Ahmad Bin Ali',  status: 'pending', submittedAt: '25 May 2026' },
  { id: 'REG003', eventCode: 'EVT-2026-001', eventName: 'Tech Talk: AI in Education', studentId: '52213000001', studentName: 'Ahmad Bin Ali',  status: 'approved', submittedAt: '20 May 2026' }
];

let regCounter = 4;

function advisorName(id) {
  const u = users.find(x => x.id === id);
  return u ? u.name : '—';
}

function eventWithMeta(e) {
  const regs = registrations.filter(r => r.eventCode === e.code);
  return {
    ...e,
    advisorName: advisorName(e.advisorId),
    registered: regs.filter(r => r.status === 'approved').length,
    pending: regs.filter(r => r.status === 'pending').length
  };
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ success: false, message: 'Not logged in.' });
    if (!roles.includes(req.session.user.role))
      return res.status(403).json({ success: false, message: 'Access denied.' });
    next();
  };
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({ secret: 'unikl-secret', resave: false, saveUninitialized: false }));
app.use(express.static(path.join(__dirname, 'public')));

// REGISTER
app.post('/api/register', (req, res) => {
  const { name, studentId, email, phone, programme, password, confirmPassword } = req.body;
  if (!name || !studentId || !email || !phone || !password || !confirmPassword)
    return res.json({ success: false, message: 'Please fill in all fields.' });
  if (password !== confirmPassword)
    return res.json({ success: false, message: 'Passwords do not match.' });
  if (users.find(u => u.id === studentId))
    return res.json({ success: false, message: 'Student ID already registered.' });

  users.push({ id: studentId, password, role: 'student', name, email, phone, programme, clubRole: 'General Member' });
  res.json({ success: true, message: 'Account created! You can now sign in.' });
});

// LOGIN
app.post('/api/login', (req, res) => {
  const { userId, password } = req.body;
  if (!userId || !password)
    return res.json({ success: false, message: 'Please enter your ID and password.' });

  const user = users.find(u => u.id === userId && u.password === password);
  if (!user) return res.json({ success: false, message: 'Invalid ID or password.' });

  req.session.user = { id: user.id, name: user.name, email: user.email, phone: user.phone, programme: user.programme, clubRole: user.clubRole, role: user.role };
  res.json({ success: true, user: req.session.user });
});

// LOGOUT
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// GET CURRENT USER
app.get('/api/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Not logged in' });
  res.json({ user: req.session.user });
});

// CHANGE PASSWORD
app.post('/api/profile/password', (req, res) => {
  if (!req.session.user) return res.status(401).json({ success: false, message: 'Not logged in.' });
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (!currentPassword || !newPassword || !confirmPassword)
    return res.json({ success: false, message: 'Please fill in all password fields.' });
  if (newPassword.length < 6)
    return res.json({ success: false, message: 'New password must be at least 6 characters.' });
  if (newPassword !== confirmPassword)
    return res.json({ success: false, message: 'New passwords do not match.' });

  const user = users.find(u => u.id === req.session.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  if (user.password !== currentPassword)
    return res.json({ success: false, message: 'Current password is incorrect.' });

  user.password = newPassword;
  res.json({ success: true, message: 'Password updated successfully.' });
});

// STUDENT: submit registration
app.post('/api/registrations', requireRole('student'), (req, res) => {
  const { eventCode } = req.body;
  if (!eventCode)
    return res.json({ success: false, message: 'Invalid event.' });
  const event = events.find(e => e.code === eventCode);
  if (!event) return res.json({ success: false, message: 'Event not found.' });
  if (event.status !== 'open') return res.json({ success: false, message: 'Event is not open for registration.' });
  const dup = registrations.find(r =>
    r.eventCode === eventCode && r.studentId === req.session.user.id && r.status !== 'rejected');
  if (dup) return res.json({ success: false, message: 'You already registered for this event.' });

  const id = 'REG' + String(regCounter++).padStart(3, '0');
  registrations.push({
    id,
    eventCode,
    eventName: event.name,
    studentId: req.session.user.id,
    studentName: req.session.user.name,
    status: 'pending',
    submittedAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  });
  res.json({ success: true, message: 'Registration submitted for approval.' });
});

// LECTURER + ADMIN: approve / reject
app.post('/api/registrations/:id/approve', requireRole('lecturer', 'admin'), (req, res) => {
  const reg = registrations.find(r => r.id === req.params.id);
  if (!reg) return res.json({ success: false, message: 'Registration not found.' });
  const event = events.find(e => e.code === reg.eventCode);
  if (req.session.user.role === 'lecturer' && event?.advisorId !== req.session.user.id)
    return res.json({ success: false, message: 'Not your event.' });
  reg.status = 'approved';
  res.json({ success: true });
});

app.post('/api/registrations/:id/reject', requireRole('lecturer', 'admin'), (req, res) => {
  const reg = registrations.find(r => r.id === req.params.id);
  if (!reg) return res.json({ success: false, message: 'Registration not found.' });
  const event = events.find(e => e.code === reg.eventCode);
  if (req.session.user.role === 'lecturer' && event?.advisorId !== req.session.user.id)
    return res.json({ success: false, message: 'Not your event.' });
  reg.status = 'rejected';
  res.json({ success: true });
});

// STUDENT stats + events
app.get('/api/student/stats', requireRole('student'), (req, res) => {
  const studentId = req.session.user.id;
  const myRegs = registrations.filter(r => r.studentId === studentId);
  const openEvents = events.filter(e => e.status === 'open').map(eventWithMeta);
  res.json({
    pending: myRegs.filter(r => r.status === 'pending').length,
    attended: myRegs.filter(r => r.status === 'approved').length,
    upcomingEvents: openEvents.length,
    eventsList: openEvents,
    registrations: myRegs
  });
});

// LECTURER stats
app.get('/api/lecturer/stats', requireRole('lecturer'), (req, res) => {
  const myEvents = events.filter(e => e.advisorId === req.session.user.id).map(eventWithMeta);
  const myCodes = myEvents.map(e => e.code);
  const myRegs = registrations.filter(r => myCodes.includes(r.eventCode));
  res.json({
    pending: myRegs.filter(r => r.status === 'pending').length,
    events: myEvents.length,
    students: myRegs.filter(r => r.status === 'approved').length,
    eventsList: myEvents,
    registrations: myRegs
  });
});

// ADMIN stats
app.get('/api/admin/stats', requireRole('admin'), (req, res) => {
  const pending = registrations.filter(r => r.status === 'pending');
  res.json({
    users: users.length,
    events: events.length,
    pending: pending.length,
    members: users.filter(u => u.role === 'student').length,
    eventsList: events.map(eventWithMeta),
    registrations,
    usersList: users.map(({ password, ...u }) => u),
    activity: [
      { text: 'Siti Nurhaliza registered for Tech Talk', time: '24 May 2026', badge: 'Pending', type: 'yellow' },
      { text: 'Ahmad Bin Ali registered for Club Dinner', time: '25 May 2026', badge: 'Pending', type: 'yellow' },
      { text: 'Ahmad Bin Ali approved for Tech Talk', time: '20 May 2026', badge: 'Approved', type: 'green' },
      { text: 'New event: Programming Hackathon 2026', time: '1 May 2026', badge: 'Event', type: 'gray' }
    ]
  });
});

// ADMIN: manage events
app.post('/api/events', requireRole('admin'), (req, res) => {
  const { name, code, date, fee, advisorId } = req.body;
  if (!name || !code || !date)
    return res.json({ success: false, message: 'Please fill in event name, code, and date.' });
  if (events.find(e => e.code === code))
    return res.json({ success: false, message: 'Event code already exists.' });

  let resolvedAdvisorId = String(advisorId || '').trim();
  const lecturers = users.filter(u => u.role === 'lecturer');
  if (!lecturers.length) {
    return res.json({ success: false, message: 'Please create at least one lecturer account first.' });
  }
  if (!resolvedAdvisorId) {
    resolvedAdvisorId = lecturers[0].id;
  }
  const advisor = lecturers.find(u => u.id === resolvedAdvisorId);
  if (!advisor) {
    return res.json({ success: false, message: 'Selected advisor was not found.' });
  }

  events.push({
    code, name, date, fee: Number(fee) || 0,
    status: 'open', advisorId: resolvedAdvisorId
  });
  res.json({ success: true });
});

app.delete('/api/events/:code', requireRole('admin'), (req, res) => {
  const idx = events.findIndex(e => e.code === req.params.code);
  if (idx === -1) return res.json({ success: false, message: 'Event not found.' });
  events.splice(idx, 1);
  registrations = registrations.filter(r => r.eventCode !== req.params.code);
  res.json({ success: true });
});

// ADMIN: manage users
app.post('/api/admin/users', requireRole('admin'), (req, res) => {
  const { id, name, email, phone, role, programme, password } = req.body;
  if (!id || !name || !email || !phone || !role || !programme || !password)
    return res.json({ success: false, message: 'Please fill in all user fields.' });
  if (password.length < 6)
    return res.json({ success: false, message: 'Password must be at least 6 characters.' });
  if (!['student', 'lecturer'].includes(role))
    return res.json({ success: false, message: 'User role must be student or lecturer.' });
  if (users.find(u => u.id === id))
    return res.json({ success: false, message: 'User ID already exists.' });
  if (users.find(u => u.email.toLowerCase() === String(email).toLowerCase()))
    return res.json({ success: false, message: 'Email already exists.' });

  let clubRole = 'General Member';
  if (role === 'lecturer') clubRole = 'Club Advisor';

  users.push({
    id: String(id).trim(),
    password,
    role,
    name: String(name).trim(),
    email: String(email).trim(),
    phone: String(phone).trim(),
    programme: String(programme).trim(),
    clubRole
  });
  res.json({ success: true });
});

app.delete('/api/admin/users/:id', requireRole('admin'), (req, res) => {
  const userId = req.params.id;
  if (userId === req.session.user.id)
    return res.json({ success: false, message: 'You cannot delete your own account.' });

  const idx = users.findIndex(u => u.id === userId);
  if (idx === -1) return res.json({ success: false, message: 'User not found.' });

  if (events.some(e => e.advisorId === userId))
    return res.json({ success: false, message: 'Cannot delete lecturer assigned as event advisor.' });

  const user = users[idx];
  users.splice(idx, 1);

  if (user.role === 'student') {
    registrations = registrations.filter(r => r.studentId !== userId);
  }

  res.json({ success: true });
});

// UPDATE PROFILE
app.post('/api/profile/update', (req, res) => {
  if (!req.session.user) return res.status(401).json({ success: false, message: 'Not logged in.' });
  const { name, email, phone, programme } = req.body;
  const user = users.find(u => u.id === req.session.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  if (name)      { user.name = name;           req.session.user.name = name; }
  if (email)     { user.email = email;         req.session.user.email = email; }
  if (phone)     { user.phone = phone;         req.session.user.phone = phone; }
  if (programme) { user.programme = programme; req.session.user.programme = programme; }
  res.json({ success: true, user: req.session.user });
});

app.listen(PORT, () => {
  console.log(`\n✅ Server running at http://localhost:${PORT}`);
  console.log(`Login → ID: 52213000001  Password: password123`);
});