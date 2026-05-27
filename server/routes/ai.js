import express from 'express';
import axios from 'axios';
import { getIncidentWithDetails, saveAIResult } from '../db.js';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = process.env.OPENROUTER_MODEL || 'gpt-4o-mini';
const allowedTypes = new Set(['summary', 'next_actions']);

function incidentContext(incident) {
  const updates = incident.updates.length
    ? incident.updates.map((update) => `- ${update.author_name}: ${update.message}`).join('\n')
    : '- No updates posted yet.';

  return `Title: ${incident.title}
Description: ${incident.description || 'No description provided.'}
Priority: ${incident.priority}
Status: ${incident.status}
Reporter: ${incident.reporter_name}
Updates:
${updates}`;
}

function fallbackResult(incident, type) {
  const priorityLabel = incident.priority.charAt(0).toUpperCase() + incident.priority.slice(1);
  const statusLabel = incident.status.replace('_', ' ');

  if (type === 'summary') {
    return `${priorityLabel} priority incident currently ${statusLabel}. ${incident.latest_update || incident.description || 'No operational update has been posted yet.'} Keep ownership clear and maintain regular stakeholder communication. [Note: AI API not configured — using rule-based fallback]`;
  }

  const actions = [
    'Assign a dedicated owner.',
    incident.priority === 'critical' || incident.priority === 'high'
      ? 'Notify stakeholders of current customer or business impact.'
      : 'Confirm scope and affected users.',
    'Check recent deployments, infrastructure changes, and alert trends.',
    'Monitor error logs and key service metrics.',
    incident.status === 'resolved' || incident.status === 'closed' ? 'Document the resolution and follow-up items.' : 'Post an update with the next checkpoint time.'
  ];

  return `${priorityLabel} priority incident currently ${statusLabel}. Suggested actions: ${actions
    .map((action, index) => `${index + 1}. ${action}`)
    .join(' ')} [Note: AI API not configured — using rule-based fallback]`;
}

async function callOpenRouter(incident, type) {
  const task =
    type === 'summary'
      ? 'Summarize the incident title, description, and all updates into 2-3 clear sentences.'
      : 'Suggest 3-5 concrete numbered next steps based on the incident details and updates.';

  const modelCandidates = [...new Set([MODEL, 'gpt-4o-mini', 'llama-3.1-8b'])];
  let lastError = null;

  for (const model of modelCandidates) {
    try {
      const response = await axios.post(
        OPENROUTER_URL,
        {
          model,
          messages: [
            {
              role: 'system',
              content:
                'You are IncidentIQ, an operations incident assistant. Be concise, practical, and specific. Do not invent facts.'
            },
            {
              role: 'user',
              content: `${task}\n\nIncident details:\n${incidentContext(incident)}`
            }
          ],
          temperature: 0.3
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'http://localhost:5173',
            'X-Title': 'IncidentIQ'
          },
          timeout: 20000
        }
      );

      return response.data?.choices?.[0]?.message?.content?.trim() || fallbackResult(incident, type);
    } catch (error) {
      lastError = error;
      const message = error.response?.data?.error?.message || error.message;
      if (/no endpoints found/i.test(message)) {
        console.warn(`OpenRouter model ${model} unsupported, trying next fallback model.`);
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error('AI request failed.');
}

export default function aiRouter() {
  const router = express.Router();

  router.post('/:id', async (req, res) => {
    const { type } = req.body;
    if (!allowedTypes.has(type)) {
      return res.status(400).json({ error: 'Type must be summary or next_actions.' });
    }

    const incident = getIncidentWithDetails(req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incident not found.' });

    try {
      const resultText = process.env.OPENROUTER_API_KEY
        ? await callOpenRouter(incident, type)
        : fallbackResult(incident, type);

      saveAIResult(req.params.id, type, resultText);
      return res.json({ result_text: resultText });
    } catch (error) {
      return res.status(502).json({
        error: 'AI request failed.',
        detail: error.response?.data?.error?.message || error.message
      });
    }
  });

  return router;
}
