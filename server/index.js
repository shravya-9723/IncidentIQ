import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import './db.js';
import aiRouter from './routes/ai.js';
import incidentsRouter from './routes/incidents.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../.env');

dotenv.config({ path: rootEnvPath });

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PATCH']
  }
});

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

io.on('connection', (socket) => {
  socket.on('incident:join', (id) => {
    socket.join(`incident:${id}`);
  });

  socket.on('incident:leave', (id) => {
    socket.leave(`incident:${id}`);
  });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/incidents', incidentsRouter(io));
app.use('/api/ai', aiRouter());

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`IncidentIQ server running on http://localhost:${PORT}`);
});
