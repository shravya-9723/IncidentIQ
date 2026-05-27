import { useState } from 'react';

const initialForm = {
  title: '',
  description: '',
  priority: 'medium',
  reporter_name: ''
};

export default function CreateIncidentForm({ onClose, onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  }

  function validate() {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Title is required.';
    if (!form.reporter_name.trim()) nextErrors.reporter_name = 'Reporter name is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setApiError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      const data = await response.json();
      if (!response.ok) {
        setErrors(data.errors || {});
        setApiError(data.error || 'Unable to create incident.');
        return;
      }

      onCreated(data);
      onClose();
    } catch {
      setApiError('Unable to reach the server. Try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 px-4 py-6">
      <form onSubmit={handleSubmit} className="w-full max-w-xl rounded-lg bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-950">New Incident</h2>
            <p className="mt-1 text-sm text-gray-500">Capture the signal quickly so the team can move.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900" aria-label="Close">
            X
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Title</span>
            <input
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
              className="mt-1 w-full rounded border border-gray-300 px-3 py-2 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="Checkout API errors"
            />
            {errors.title && <span className="mt-1 block text-sm text-rose-600">{errors.title}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Description</span>
            <textarea
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              className="mt-1 min-h-28 w-full resize-y rounded border border-gray-300 px-3 py-2 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="What changed, who is affected, and what do we know so far?"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Priority</span>
              <select
                value={form.priority}
                onChange={(event) => updateField('priority', event.target.value)}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-gray-700">Reporter Name</span>
              <input
                value={form.reporter_name}
                onChange={(event) => updateField('reporter_name', event.target.value)}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="Avery"
              />
              {errors.reporter_name && <span className="mt-1 block text-sm text-rose-600">{errors.reporter_name}</span>}
            </label>
          </div>
        </div>

        {apiError && <p className="mt-4 rounded bg-rose-50 px-3 py-2 text-sm text-rose-700">{apiError}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-gray-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create Incident'}
          </button>
        </div>
      </form>
    </div>
  );
}
