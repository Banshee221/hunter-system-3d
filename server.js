require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const { DEF, clean } = require('./validate');

const { MONGODB_URI, JWT_SECRET, PORT = 3000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const UserSchema = new mongoose.Schema({
  username: String,
  usernameLower: { type: String, unique: true, index: true },
  passHash: String,
  data: { type: mongoose.Schema.Types.Mixed, default: () => ({ ...DEF }) },
  lvl: { type: Number, default: 1 },
  best: { type: Number, default: 1 },
  createdAt: { type: Date, default: Date.now },
  lastLogin: Date
});
UserSchema.index({ best: -1, lvl: -1 });
const User = mongoose.model('User', UserSchema);

const app = express();
app.set('trust proxy', 1); // needed behind Render's proxy so rate limits see real IPs
app.use(helmet({ contentSecurityPolicy: false })); // game loads three.js from cdnjs
app.use(express.json({ limit: '10kb' }));

const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts, try again later' } });
const saveLimit = rateLimit({ windowMs: 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false, message: { error: 'Slow down' } });

const NAME = /^[A-Za-z0-9_]{3,16}$/;
const sign = (u) => jwt.sign({ id: u._id }, JWT_SECRET, { expiresIn: '30d' });
const pub = (u) => ({ username: u.username, data: u.data });

async function needUser(req, res, next) {
  try {
    const t = (req.headers.authorization || '').replace('Bearer ', '');
    const { id } = jwt.verify(t, JWT_SECRET);
    const u = await User.findById(id);
    if (!u) throw new Error('no user');
    req.u = u;
    next();
  } catch (e) {
    res.status(401).json({ error: 'Please log in again' });
  }
}

app.post('/api/register', authLimit, async (req, res) => {
  try {
    const { username, password, data } = req.body || {};
    if (typeof username !== 'string' || !NAME.test(username)) return res.status(400).json({ error: 'Name must be 3-16 letters, numbers or _' });
    if (typeof password !== 'string' || password.length < 6 || password.length > 72) return res.status(400).json({ error: 'Password must be 6-72 characters' });
    const lower = username.toLowerCase();
    if (await User.exists({ usernameLower: lower })) return res.status(409).json({ error: 'That name is taken' });
    const d = clean(data) || { ...DEF };
    const u = await User.create({ username, usernameLower: lower, passHash: await bcrypt.hash(password, 10), data: d, lvl: d.lvl, best: d.best, lastLogin: new Date() });
    res.json({ token: sign(u), user: pub(u) });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'That name is taken' });
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', authLimit, async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Enter name and password' });
    const u = await User.findOne({ usernameLower: username.toLowerCase() });
    if (!u || !(await bcrypt.compare(password, u.passHash))) return res.status(401).json({ error: 'Wrong name or password' });
    u.lastLogin = new Date();
    await u.save();
    res.json({ token: sign(u), user: pub(u) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/me', needUser, (req, res) => res.json({ user: pub(req.u) }));

app.post('/api/save', saveLimit, needUser, async (req, res) => {
  try {
    const d = clean(req.body);
    if (!d) return res.status(400).json({ error: 'Invalid save' });
    await User.updateOne({ _id: req.u._id }, { $set: { data: d, lvl: d.lvl, best: d.best } });
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/leaderboard', async (req, res) => {
  try {
    const list = await User.find({}, 'username lvl best -_id').sort({ best: -1, lvl: -1 }).limit(10).lean();
    res.json({ list });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/health', (req, res) => res.send('ok'));
app.use(express.static(path.join(__dirname, 'public')));

mongoose.connect(MONGODB_URI).then(() => {
  app.listen(PORT, () => console.log('Hunter System 3D running on port ' + PORT));
}).catch((e) => {
  console.error('MongoDB connection failed:', e.message);
  process.exit(1);
});
