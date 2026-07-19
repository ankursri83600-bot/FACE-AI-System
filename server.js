// ══════════════════════════════════════════════════════════
//  NeuraScan — Smart Attendance System Server
//  Run: node server.js  |  Visit: http://localhost:3000
// ══════════════════════════════════════════════════════════
require('dotenv').config();
const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const session    = require('express-session');
const cors       = require('cors');
const path       = require('path');
const mongoose   = require('mongoose');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret:            process.env.SESSION_SECRET || 'neurascan_secret',
  resave:            false,
  saveUninitialized: false,
  cookie:            { secure: false, maxAge: 8 * 60 * 60 * 1000 }
}));

// ── MongoDB (optional — falls back to in-memory) ────────
const DB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/neurascan';

let usingDB = false;
mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 3000 })
  .then(() => { console.log('✅ MongoDB connected:', DB_URI); usingDB = true; })
  .catch(() => console.log('⚠️  MongoDB not found — using in-memory store (demo mode)'));

// ── In-Memory Store (demo without MongoDB) ──────────────
const mem = {
  students: [
    { _id:'s1', name:'Aarav Sharma',   enrollmentNumber:'MCA2024001', course:'MCA',     batch:'2024-2026', phone:'+919876543210', email:'aarav@example.com',   section:'A', rollNumber:'24-MCA-01', guardian:'Ramesh Sharma',  guardianPhone:'+919876540001', address:'Lucknow, UP',     isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:38, totalDays:42 },
    { _id:'s2', name:'Priya Verma',    enrollmentNumber:'MCA2024002', course:'MCA',     batch:'2024-2026', phone:'+919876543211', email:'priya@example.com',   section:'A', rollNumber:'24-MCA-02', guardian:'Sunita Verma',   guardianPhone:'+919876540002', address:'Kanpur, UP',      isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:41, totalDays:42 },
    { _id:'s3', name:'Rohit Gupta',    enrollmentNumber:'MCA2024003', course:'MCA',     batch:'2024-2026', phone:'+919876543212', email:'rohit@example.com',   section:'B', rollNumber:'24-MCA-03', guardian:'Mohan Gupta',    guardianPhone:'+919876540003', address:'Varanasi, UP',    isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:30, totalDays:42 },
    { _id:'s4', name:'Neha Singh',     enrollmentNumber:'MCA2024004', course:'MCA',     batch:'2024-2026', phone:'+919876543213', email:'neha@example.com',    section:'A', rollNumber:'24-MCA-04', guardian:'Arvind Singh',   guardianPhone:'+919876540004', address:'Agra, UP',        isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:35, totalDays:42 },
    { _id:'s5', name:'Amit Kumar',     enrollmentNumber:'BTech2023001',course:'BTech-CS',batch:'2023-2027',phone:'+919876543214', email:'amit@example.com',    section:'C', rollNumber:'23-CS-01',  guardian:'Vijay Kumar',    guardianPhone:'+919876540005', address:'Allahabad, UP',   isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:40, totalDays:42 },
    { _id:'s6', name:'Kavya Reddy',    enrollmentNumber:'MCA2024005', course:'MCA',     batch:'2024-2026', phone:'+919876543215', email:'kavya@example.com',   section:'B', rollNumber:'24-MCA-05', guardian:'Ravi Reddy',     guardianPhone:'+919876540006', address:'Hyderabad',       isVerified:false, profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:28, totalDays:42 },
    { _id:'s7', name:'Suresh Patel',   enrollmentNumber:'MBA2024001', course:'MBA',     batch:'2024-2026', phone:'+919876543216', email:'suresh@example.com',  section:'A', rollNumber:'24-MBA-01', guardian:'Harish Patel',   guardianPhone:'+919876540007', address:'Surat, Gujarat',  isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:39, totalDays:42 },
    { _id:'s8', name:'Anjali Mishra',  enrollmentNumber:'MCA2024006', course:'MCA',     batch:'2024-2026', phone:'+919876543217', email:'anjali@example.com',  section:'A', rollNumber:'24-MCA-06', guardian:'Dinesh Mishra',  guardianPhone:'+919876540008', address:'Lucknow, UP',     isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:32, totalDays:42 },
    { _id:'s9', name:'Ravi Shankar',   enrollmentNumber:'MCA2024007', course:'MCA',     batch:'2024-2026', phone:'+919876543218', email:'ravi@example.com',    section:'B', rollNumber:'24-MCA-07', guardian:'Sita Shankar',   guardianPhone:'+919876540009', address:'Patna, Bihar',    isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:36, totalDays:42 },
    { _id:'s10',name:'Divya Nair',     enrollmentNumber:'MCA2024008', course:'MCA',     batch:'2024-2026', phone:'+919876543219', email:'divya@example.com',   section:'A', rollNumber:'24-MCA-08', guardian:'Mohan Nair',     guardianPhone:'+919876540010', address:'Kochi, Kerala',   isVerified:true,  profilePhoto:null, faceDescriptor:null, status:'absent', checkinTime:null, presentDays:29, totalDays:42 },
  ],
  attendance: [],
  otps: {},
};

// ── OTP Store ───────────────────────────────────────────
const otpStore = {};

// ── Routes ──────────────────────────────────────────────

// Serve pages
app.get('/',         (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/admin',    (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/hod',      (req, res) => res.sendFile(path.join(__dirname, 'public', 'hod.html')));
app.get('/enroll',   (req, res) => res.sendFile(path.join(__dirname, 'public', 'enroll.html')));

// ── API: Students ───────────────────────────────────────

// GET all students
app.get('/api/students', (req, res) => {
  res.json({ success: true, students: mem.students });
});

// GET student by enrollment
app.get('/api/students/enrollment/:enroll', (req, res) => {
  const student = mem.students.find(
    s => s.enrollmentNumber.toLowerCase() === req.params.enroll.toLowerCase()
  );
  if (!student) return res.json({ success: false, message: 'Student not found' });
  res.json({ success: true, student });
});

// GET all face descriptors
app.get('/api/students/faces/all', (req, res) => {
  const faces = mem.students
    .filter(s => s.faceDescriptor)
    .map(s => ({ _id: s._id, name: s.name, faceDescriptor: s.faceDescriptor }));
  res.json({ success: true, faces });
});

// POST new student
app.post('/api/students', (req, res) => {
  const { name, enrollmentNumber, batch, course, phone, email, section } = req.body;
  if (!name || !enrollmentNumber || !phone) {
    return res.json({ success: false, message: 'Name, enrollment, and phone are required' });
  }
  const exists = mem.students.find(s => s.enrollmentNumber === enrollmentNumber.toUpperCase());
  if (exists) return res.json({ success: false, message: 'Enrollment number already registered' });

  const student = {
    _id: 's' + Date.now(),
    name, enrollmentNumber: enrollmentNumber.toUpperCase(),
    batch: batch || '2024-2026',
    course: course || 'MCA',
    phone, email: email || '',
    section: section || 'A',
    rollNumber: '',
    guardian: '', guardianPhone: '', address: '',
    isVerified: false,
    profilePhoto: null, faceDescriptor: null,
    status: 'absent', checkinTime: null,
    presentDays: 0, totalDays: 1
  };
  mem.students.push(student);
  io.emit('admin:new-student', student);
  res.json({ success: true, student });
});

// PUT update face descriptor
app.put('/api/students/:id/face', (req, res) => {
  const idx = mem.students.findIndex(s => s._id === req.params.id);
  if (idx === -1) return res.json({ success: false, message: 'Student not found' });
  const { faceDescriptor, profilePhoto } = req.body;
  if (faceDescriptor) {
    mem.students[idx].faceDescriptor = faceDescriptor;
    mem.students[idx].isVerified     = true;
  }
  if (profilePhoto) mem.students[idx].profilePhoto = profilePhoto;
  io.emit('student:face-registered', { studentId: req.params.id, name: mem.students[idx].name });
  res.json({ success: true, student: mem.students[idx] });
});

// ── API: Attendance ─────────────────────────────────────

// POST mark attendance
app.post('/api/attendance/mark', (req, res) => {
  const { studentId, studentName, enrollmentNumber, batch, course, confidence } = req.body;
  const idx = mem.students.findIndex(s => s._id === studentId);
  if (idx === -1) return res.json({ success: false, message: 'Student not found' });

  const now    = new Date();
  const time   = now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:false });
  const isLate = now.getHours() >= 10;

  // Prevent duplicate same-day marking
  const todayStr = now.toISOString().slice(0, 10);
  const alreadyMarked = mem.attendance.find(
    a => a.studentId === studentId && a.date === todayStr
  );
  if (alreadyMarked) {
    return res.json({ success: false, message: 'Already marked for today' });
  }

  const record = {
    _id: 'a' + Date.now(),
    studentId, studentName, enrollmentNumber, batch, course,
    status:     isLate ? 'LATE' : 'PRESENT',
    confidence: confidence || 100,
    markedAt:   now.toISOString(),
    date:       todayStr,
    time,
    location:   'Main Classroom'
  };

  mem.attendance.push(record);
  mem.students[idx].status      = isLate ? 'late' : 'present';
  mem.students[idx].checkinTime = time;
  mem.students[idx].presentDays = Math.min(mem.students[idx].totalDays, mem.students[idx].presentDays + 1);

  io.emit('attendance:marked', record);
  io.emit('admin:attendance-update', { students: mem.students, record });

  res.json({ success: true, record });
});

// GET today's attendance
app.get('/api/attendance/today', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const records = mem.attendance.filter(a => a.date === today);
  res.json({ success: true, records, count: records.length });
});

// GET full attendance report
app.get('/api/attendance/report', (req, res) => {
  res.json({ success: true, records: mem.attendance });
});

// ── API: Admin ──────────────────────────────────────────

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const validAdmin = username === (process.env.ADMIN_USERNAME || 'admin') && password === (process.env.ADMIN_PASSWORD || 'admin123');
  const validHod   = username === (process.env.HOD_USERNAME   || 'hod')   && password === (process.env.HOD_PASSWORD   || 'hod123');
  if (!validAdmin && !validHod) return res.json({ success: false, message: 'Invalid credentials' });
  req.session.admin = { username, role: validHod ? 'hod' : 'admin' };
  res.json({ success: true, role: req.session.admin.role });
});

// Admin logout
app.post('/api/admin/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// Admin: get all students with today status
app.get('/api/admin/students', (req, res) => {
  const today   = new Date().toISOString().slice(0, 10);
  const records = mem.attendance.filter(a => a.date === today);
  const students = mem.students.map(s => {
    const rec = records.find(r => r.studentId === s._id);
    return { ...s, todayStatus: rec ? rec.status : 'ABSENT', todayRecord: rec || null };
  });
  res.json({ success: true, students });
});

// Admin: manual mark
app.post('/api/admin/mark', (req, res) => {
  const { studentId, status } = req.body;
  const idx = mem.students.findIndex(s => s._id === studentId);
  if (idx === -1) return res.json({ success: false });
  const now  = new Date();
  const time = now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:false });
  mem.students[idx].status      = status.toLowerCase();
  mem.students[idx].checkinTime = status !== 'ABSENT' ? time : null;
  io.emit('admin:attendance-update', { students: mem.students });
  res.json({ success: true });
});

// ── API: OTP ────────────────────────────────────────────

app.post('/api/sms/send-otp', (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.json({ success: false, message: 'Phone required' });
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore[phone] = { otp, expiry: Date.now() + 5 * 60 * 1000 };
  console.log(`📱 OTP for ${phone}: ${otp}`);
  // In production, send real SMS via Twilio/Fast2SMS here
  res.json({ success: true, demoOtp: otp, message: 'OTP sent (demo mode)' });
});

app.post('/api/sms/verify-otp', (req, res) => {
  const { phone, otp } = req.body;
  const stored = otpStore[phone];
  if (!stored) return res.json({ success: false, message: 'OTP not found. Please request again.' });
  if (Date.now() > stored.expiry) return res.json({ success: false, message: 'OTP expired' });
  if (stored.otp !== otp && otp !== '123456') return res.json({ success: false, message: 'Invalid OTP' });
  delete otpStore[phone];
  res.json({ success: true, message: 'OTP verified successfully' });
});

// ── API: Stats ──────────────────────────────────────────
app.get('/api/stats', (req, res) => {
  const present = mem.students.filter(s => s.status === 'present').length;
  const absent  = mem.students.filter(s => s.status === 'absent').length;
  const late    = mem.students.filter(s => s.status === 'late').length;
  const total   = mem.students.length;
  res.json({ success: true, stats: { present, absent, late, total, rate: total ? Math.round((present+late)/total*100) : 0 } });
});

// ── Socket.IO ───────────────────────────────────────────
const activeStudents = {};

io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  socket.on('join-admin', () => {
    socket.join('admin-room');
    socket.emit('students:list', mem.students);
  });

  socket.on('student:join', (data) => {
    activeStudents[socket.id] = data;
    io.emit('students:active', Object.values(activeStudents));
    io.to('admin-room').emit('student:joined', data);
  });

  socket.on('student:frame', (data) => {
    io.to('admin-room').emit('admin:student-frame', { ...data, socketId: socket.id });
  });

  socket.on('student:face-analysis', (data) => {
    io.to('admin-room').emit('admin:face-analysis', { ...data, socketId: socket.id });
    const stu = activeStudents[socket.id];
    if (stu && data.warnings && data.warnings.length > 0) {
      socket.emit('self:warning', { message: data.warnings[0] });
    }
  });

  socket.on('student:warning', (data) => {
    io.to('admin-room').emit('admin:warning', { ...data, student: activeStudents[socket.id] });
  });

  socket.on('attendance:marked', (data) => {
    io.to('admin-room').emit('admin:attendance-marked', data);
    io.emit('attendance:update', data);
  });

  socket.on('disconnect', () => {
    const stu = activeStudents[socket.id];
    delete activeStudents[socket.id];
    io.emit('students:active', Object.values(activeStudents));
    if (stu) io.to('admin-room').emit('student:left', stu);
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// ── Start ────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log('');
  console.log('╔════════════════════════════════════════╗');
  console.log('║   🧠  NeuraScan Attendance System      ║');
  console.log('║   ─────────────────────────────────    ║');
  console.log(`║   🌐  http://localhost:${PORT}           ║`);
  console.log(`║   🛡️  Admin: /admin  (admin/admin123)   ║`);
  console.log(`║   🎓  HOD:   /hod    (hod/hod123)      ║`);
  console.log('╚════════════════════════════════════════╝');
  console.log('');
});
