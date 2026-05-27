import { useState } from 'react';

const initialForm = {
  message: '',
  author_name: ''
};

export default function PostUpdate({ incidentId, onPosted, disabled = false }) {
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
    if (!form.message.trim()) nextErrors.message = 'Update message is required.';
    if (!form.author_name.trim()) nextErrors.author_name = 'Author name is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setApiError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await fetch(`/api/incidents/${incidentId}/updates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();

      if (!response.ok) {
        setErrors(data.errors || {});
        setApiError(data.error || 'Unable to post update.');
        return;
      }

      onPosted(data);
      setForm(initialForm);
    } catch {
      setApiError('Unable to reach the server. Try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      {disabled && (
        <p className="mb-4 rounded bg-gray-100 px-3 py-2 text-sm font-medium text-gray-600">
          This incident is closed. Further updates are disabled.
        </p>
      )}
      <label className="block">
        <span className="text-sm font-medium text-gray-700">Update</span>
        <textarea
          value={form.message}
          onChange={(event) => updateField('message', event.target.value)}
          disabled={disabled}
          className="mt-1 min-h-24 w-full resize-y rounded border border-gray-300 px-3 py-2 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          placeholder="Share the latest finding, mitigation, or checkpoint."
        />
        {errors.message && <span className="mt-1 block text-sm text-rose-600">{errors.message}</span>}
      </label>

      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Author Name</span>
          <input
          value={form.author_name}
          onChange={(event) => updateField('author_name', event.target.value)}
          disabled={disabled}
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          placeholder="Jordan"
          />
          {errors.author_name && <span className="mt-1 block text-sm text-rose-600">{errors.author_name}</span>}
        </label>

        <button
          type="submit"
          disabled={submitting || disabled}
          className="mt-6 rounded bg-gray-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Posting...' : 'Post Update'}
        </button>
      </div>

      {apiError && <p className="mt-3 rounded bg-rose-50 px-3 py-2 text-sm text-rose-700">{apiError}</p>}
    </form>
  );
}
