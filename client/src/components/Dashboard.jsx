import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CreateIncidentForm from './CreateIncidentForm.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import StatusBadge from './StatusBadge.jsx';
import { socket } from '../socket.js';

function relativeTime(dateValue) {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function SkeletonCard() {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
      <div className="mt-4 flex gap-2">
        <div className="h-6 w-20 animate-pulse rounded bg-gray-200" />
        <div className="h-6 w-24 animate-pulse rounded bg-gray-200" />
      </div>
      <div className="mt-5 h-4 w-full animate-pulse rounded bg-gray-200" />
      <div className="mt-2 h-4 w-4/5 animate-pulse rounded bg-gray-200" />
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  async function fetchIncidents() {
    setError('');
    try {
      const response = await fetch('/api/incidents');
      if (!response.ok) throw new Error('Unable to load incidents.');
      setIncidents(await response.json());
    } catch (err) {
      setError(err.message || 'Unable to load incidents.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchIncidents();

    function handleIncidentUpdated(updatedIncident) {
      setIncidents((current) => {
        const exists = current.some((incident) => incident.id === updatedIncident.id);
        const next = exists
          ? current.map((incident) => (incident.id === updatedIncident.id ? updatedIncident : incident))
          : [updatedIncident, ...current];
        return [...next].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
      });
    }

    socket.on('incident:updated', handleIncidentUpdated);
    return () => socket.off('incident:updated', handleIncidentUpdated);
  }, []);

  function handleCreated(incident) {
    setIncidents((current) => [incident, ...current]);
  }

  const activeIncidents = incidents.filter((incident) => incident.status !== 'closed');
  const closedIncidents = incidents.filter((incident) => incident.status === 'closed');

  function renderIncidentCard(incident) {
    const isClosed = incident.status === 'closed';

    return (
      <button
        key={incident.id}
        onClick={() => navigate(`/incidents/${incident.id}`)}
        className={`rounded-lg border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md ${
          isClosed ? 'border-gray-300 bg-gray-100 opacity-85' : 'border-gray-200 bg-white'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-2 text-lg font-semibold text-gray-950">{incident.title}</h2>
          <StatusBadge status={incident.status} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <PriorityBadge priority={incident.priority} />
          <span className="text-xs font-medium text-gray-500">Reported by {incident.reporter_name}</span>
        </div>
        <p className="mt-4 line-clamp-3 min-h-16 text-sm leading-6 text-gray-600">
          {incident.latest_update || incident.description || 'No updates posted yet.'}
        </p>
        <p className="mt-4 text-xs font-semibold uppercase text-gray-400">{relativeTime(incident.created_at)}</p>
      </button>
    );
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-4 border-b border-gray-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-950">IncidentIQ</h1>
            <p className="mt-1 text-sm font-medium text-gray-500">Real-Time Incident Room</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="rounded bg-gray-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-800"
          >
            New Incident
          </button>
        </header>

        {error && <p className="mt-6 rounded bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

        {loading ? (
          <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </section>
        ) : incidents.length === 0 ? (
          <section className="flex min-h-[50vh] items-center justify-center text-center">
            <p className="text-lg font-medium text-gray-500">No incidents yet. Create one to get started.</p>
          </section>
        ) : (
          <div className="mt-6 space-y-8">
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-950">Active Incidents</h2>
                <span className="text-sm font-medium text-gray-500">{activeIncidents.length}</span>
              </div>
              {activeIncidents.length ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{activeIncidents.map(renderIncidentCard)}</div>
              ) : (
                <p className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">
                  No active incidents.
                </p>
              )}
            </section>

            {closedIncidents.length > 0 && (
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-950">Closed Incidents</h2>
                  <span className="text-sm font-medium text-gray-500">{closedIncidents.length}</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{closedIncidents.map(renderIncidentCard)}</div>
              </section>
            )}
          </div>
        )}
      </div>

      {showModal && <CreateIncidentForm onClose={() => setShowModal(false)} onCreated={handleCreated} />}
    </main>
  );
}
