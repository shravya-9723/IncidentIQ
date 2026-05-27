import express from 'express';
import {
  createIncident,
  createIncidentUpdate,
  getIncidentById,
  getIncidentWithDetails,
  listIncidents,
  updateIncidentStatus
} from '../db.js';

const allowedPriorities = new Set(['low', 'medium', 'high', 'critical']);
const allowedStatuses = new Set(['open', 'investigating', 'resolved', 'closed']);

export default function incidentsRouter(io) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json(listIncidents());
  });

  router.post('/', (req, res) => {
    const { title, description, priority = 'medium', reporter_name } = req.body;
    const errors = {};

    if (!title?.trim()) errors.title = 'Title is required.';
    if (!reporter_name?.trim()) errors.reporter_name = 'Reporter name is required.';
    if (!allowedPriorities.has(priority)) errors.priority = 'Priority must be low, medium, high, or critical.';

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    const incident = createIncident({
      title: title.trim(),
      description: description?.trim() || '',
      priority,
      reporter_name: reporter_name.trim()
    });

    return res.status(201).json(incident);
  });

  router.get('/:id', (req, res) => {
    const incident = getIncidentWithDetails(req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incident not found.' });
    return res.json(incident);
  });

  router.patch('/:id/status', (req, res) => {
    const { status } = req.body;
    if (!allowedStatuses.has(status)) {
      return res.status(400).json({ error: 'Status must be open, investigating, resolved, or closed.' });
    }

    const existing = getIncidentById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Incident not found.' });
    if (existing.status === 'closed' && status !== 'closed') {
      return res.status(409).json({ error: 'Closed incidents cannot be reopened or changed.' });
    }
    if (status === 'closed' && existing.status !== 'resolved') {
      return res.status(409).json({ error: 'Only resolved incidents can be closed.' });
    }

    const incident = updateIncidentStatus(req.params.id, status);
    io.emit('incident:updated', incident);
    return res.json(incident);
  });

  router.post('/:id/updates', (req, res) => {
    const { message, author_name } = req.body;
    const errors = {};

    if (!message?.trim()) errors.message = 'Update message is required.';
    if (!author_name?.trim()) errors.author_name = 'Author name is required.';
    if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

    const incident = getIncidentById(req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incident not found.' });
    if (incident.status === 'closed') {
      return res.status(409).json({ error: 'Closed incidents cannot receive new updates.' });
    }

    const update = createIncidentUpdate(req.params.id, {
      message: message.trim(),
      author_name: author_name.trim()
    });

    io.to(`incident:${req.params.id}`).emit('update:new', update);
    io.emit('incident:updated', getIncidentById(req.params.id));
    return res.status(201).json(update);
  });

  return router;
}
