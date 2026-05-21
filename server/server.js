

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const http = require('http');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboards');
const datasetRoutes = require('./routes/datasets');
const widgetRoutes = require('./routes/widgets');
const versionsRoutes = require('./routes/versions');
const rolesRoutes = require('./routes/roles');

const db = require('./config/db');

const app = express();
const server = http.createServer(app);

const { initSocket } = require('./socket');
initSocket(server);

app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(express.json({ limit: '50mb' }));

app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { error: 'Too many requests. Please try again later.' },
});
app.use('/api/auth', limiter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboards', dashboardRoutes);
app.use('/api/datasets', datasetRoutes);
app.use('/api', widgetRoutes);
app.use('/api', versionsRoutes);
app.use('/api', rolesRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {

    await db.query('SELECT NOW()');
    console.log('✅ Database connection successful');

    const fs = require('fs');
    const schemaPath = path.join(__dirname, 'db', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf-8');
      await db.query(schema);
      console.log('✅ Database tables created/verified');
    }

    server.listen(PORT, () => {
      console.log(`\n🚀 Server running at http://localhost:${PORT}`);
      console.log(`📊 API endpoints:`);
      console.log(`   POST /api/auth/signup`);
      console.log(`   POST /api/auth/login`);
      console.log(`   POST /api/auth/refresh`);
      console.log(`   GET  /api/auth/me`);
      console.log(`   GET  /api/dashboards`);
      console.log(`   POST /api/dashboards`);
      console.log(`   POST /api/datasets/upload`);
      console.log(`   GET  /api/health\n`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
