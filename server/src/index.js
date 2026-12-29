import express from 'express';
import mongoose from 'mongoose';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import cors from 'cors';
import helmet from 'helmet';
import { startRetention } from './services/retention.js';
import { auth } from './auth.js';
import { pub } from './routes/public.js';
import { manage } from './routes/admin/index.js';

const { MONGO_URI, SESSION_SECRET, CLIENT_ORIGIN, PORT = 4000, NODE_ENV } = process.env;
if (!MONGO_URI || !SESSION_SECRET || !CLIENT_ORIGIN) throw new Error('Check the .env configuration');
await mongoose.connect(MONGO_URI);

const app = express();
const prod = NODE_ENV === 'production';
if (prod) app.set('trust proxy', 1);
app.use(
  helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }),
  cors({ origin: CLIENT_ORIGIN, credentials: true }),
  express.json({ limit: '100kb' }),
);
app.use(
  (
    req,
    res,
    next, // CSRF protection
  ) =>
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('origin') !== CLIENT_ORIGIN
      ? res.status(403).json({ error: 'BAD_ORIGIN' })
      : next(),
);
app.use(
  session({
    name: 'sid',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true, // Extend the session by 30 minutes on each request
    store: MongoStore.create({ client: mongoose.connection.getClient() }),
    cookie: { httpOnly: true, sameSite: 'lax', secure: prod, maxAge: 30 * 60_000 },
  }),
);
app.use('/api/admin/auth', auth);
app.use('/api', pub);
app.use('/api/admin', manage);
app.use('/uploads', express.static('uploads'));
app.use((err, req, res, next) => {
  console.error(err);
  res
    .status(err.status || (err.name === 'MulterError' || err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500))
    .json({ error: 'SERVER_ERROR' });
});
startRetention();
app.listen(PORT, () => console.log(`API http://localhost:${PORT}`));
