import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AIPanel from './AIPanel.jsx';
import PostUpdate from './PostUpdate.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import StatusBadge from './StatusBadge.jsx';
import UpdateFeed from './UpdateFeed.jsx';
import { socket } from '../socket.js';

function formatCreated(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
}

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [closeSaving, setCloseSaving] = useState(false);
  const [closeError, setCloseError] = useState('');

  async function fetchIncident() {
    setError('');
    try {
      const response = await fetch(`/api/incidents/${id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load incident.');
      setIncident(data);
    } catch (err) {
      setError(err.message || 'Unable to load incident.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchIncident();
    socket.emit('incident:join', id);

    function handleNewUpdate(update) {
      if (String(update.incident_id) !== String(id)) return;
      setIncident((current) => {
        if (!current || current.updates.some((item) => item.id === update.id)) return current;
        return {
          ...current,
          latest_update: update.message,
          updates: [...current.updates, update]
        };
      });
    }

    function handleIncidentUpdated(updatedIncident) {
      if (String(updatedIncident.id) !== String(id)) return;
      setIncident((current) => (current ? { ...current, ...updatedIncident } : current));
    }

    socket.on('update:new', handleNewUpdate);
    socket.on('incident:updated', handleIncidentUpdated);

    return () => {
      socket.emit('incident:leave', id);
      socket.off('update:new', handleNewUpdate);
      socket.off('incident:updated', handleIncidentUpdated);
    };
  }, [id]);

  async function changeStatus(status) {
    if (!incident || status === incident.status) return;
    const previous = incident.status;
    setIncident((current) => ({ ...current, status }));
    setStatusError('');
    setCloseError('');
    setStatusSaving(true);

    try {
      const response = await fetch(`/api/incidents/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to update status.');
      setIncident((current) => ({ ...current, ...data }));
    } catch (err) {
      setIncident((current) => ({ ...current, status: previous }));
      setStatusError(err.message || 'Unable to update status.');
    } finally {
      setStatusSaving(false);
    }
  }

  async function closeIncident() {
    if (!incident || incident.status === 'closed') return;

    const previous = incident.status;
    setIncident((current) => ({ ...current, status: 'closed' }));
    setCloseError('');
    setStatusError('');
    setCloseSaving(true);

    try {
      const response = await fetch(`/api/incidents/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'closed' })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to close incident.');
      setIncident((current) => ({ ...current, ...data }));
    } catch (err) {
      setIncident((current) => ({ ...current, status: previous }));
      setCloseError(err.message || 'Unable to close incident.');
    } finally {
      setCloseSaving(false);
    }
  }

  const sortedUpdates = useMemo(() => {
    if (!incident?.updates) return [];
    return [...incident.updates].sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || a.id - b.id);
  }, [incident]);

  function handlePosted(update) {
    setIncident((current) => {
      if (!current || current.updates.some((item) => item.id === update.id)) return current;
      return {
        ...current,
        latest_update: update.message,
        updates: [...current.updates, update]
      };
    });
  }

  const isClosed = incident?.status === 'closed';
  const canClose = incident?.status === 'resolved';

  if (loading) {
    return (
      <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-lg border border-gray-200 bg-white p-8 text-gray-500 shadow-sm">Loading incident...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-lg border border-rose-200 bg-rose-50 p-8 text-rose-700">{error}</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(320px,2fr)]">
        <section className="min-w-0">
          <button
            onClick={() => navigate('/')}
            className="mb-4 rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Back
          </button>

          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-gray-950">{incident.title}</h1>
                <p className="mt-2 whitespace-pre-wrap leading-7 text-gray-700">{incident.description || 'No description provided.'}</p>
                <p className="mt-3 text-sm text-gray-500">
                  Reported by <span className="font-semibold text-gray-700">{incident.reporter_name}</span> on {formatCreated(incident.created_at)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <StatusBadge status={incident.status} />
                <PriorityBadge priority={incident.priority} />
                {isClosed && (
                  <span className="inline-flex items-center rounded bg-gray-900 px-2 py-1 text-xs font-semibold text-white">
                    Incident closed
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(220px,320px)_auto] sm:items-end">
              <div>
                <label className="block text-sm font-medium text-gray-700" htmlFor="status">
                  Status
                </label>
                <select
                  id="status"
                  value={incident.status}
                  disabled={statusSaving || closeSaving || isClosed}
                  onChange={(event) => changeStatus(event.target.value)}
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                  {isClosed && <option value="closed">Closed</option>}
                </select>
                {statusSaving && <p className="mt-1 text-sm text-gray-500">Saving status...</p>}
                {statusError && <p className="mt-1 text-sm text-rose-600">{statusError}</p>}
              </div>

              <div>
                <button
                  type="button"
                  onClick={closeIncident}
                  disabled={!canClose || closeSaving}
                  className="rounded bg-gray-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {closeSaving ? 'Closing...' : 'Close Incident'}
                </button>
                {!isClosed && !canClose && (
                  <p className="mt-1 text-xs font-medium text-gray-500">Resolve the incident before closing it.</p>
                )}
                {closeError && <p className="mt-1 text-sm text-rose-600">{closeError}</p>}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="mb-3 text-lg font-semibold text-gray-950">Update Feed</h2>
            <UpdateFeed updates={sortedUpdates} />
          </div>

          <div className="mt-6">
            <PostUpdate incidentId={id} onPosted={handlePosted} disabled={isClosed} />
          </div>
        </section>

        <AIPanel incidentId={id} initialResult={incident.latest_ai_result} />
      </div>
    </main>
  );
}
