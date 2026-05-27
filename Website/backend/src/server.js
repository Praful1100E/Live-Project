import express from 'express';
import helmet from 'helmet';
import cors from 'cors';

const app = express();

app.use(helmet());
app.use(cors({
  origin: ['http://localhost:5173'],
  credentials: false
}));

app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'webbrowser-layout-backend' });
});

// Simple route to demonstrate frontend-backend separation
app.get('/api/info', (req, res) => {
  res.json({
    name: 'ProBrowser API',
    env: process.env.NODE_ENV || 'development'
  });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`[backend] listening on http://localhost:${port}`);
});

