import { useEffect, useState } from 'react';

export default function AIPanel({ incidentId, initialResult }) {
  const [result, setResult] = useState(initialResult?.result_text || '');
  const [loadingType, setLoadingType] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(initialResult?.result_text || '');
    setError('');
    setLoadingType('');
  }, [incidentId, initialResult]);

  async function requestAI(type) {
    setError('');
    setLoadingType(type);
    try {
      const response = await fetch(`/api/ai/${incidentId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'AI request failed.');
      setResult(data.result_text);
    } catch (err) {
      setError(err.message || 'AI request failed.');
    } finally {
      setLoadingType('');
    }
  }

  const disabled = Boolean(loadingType);

  return (
    <aside className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm lg:sticky lg:top-6">
      <h2 className="text-lg font-semibold text-gray-950">AI Assist</h2>
      <div className="mt-4 grid gap-3">
        <button
          onClick={() => requestAI('summary')}
          disabled={disabled}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loadingType === 'summary' ? 'Summarizing...' : 'Summarize Incident'}
        </button>
        <button
          onClick={() => requestAI('next_actions')}
          disabled={disabled}
          className="rounded border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loadingType === 'next_actions' ? 'Thinking...' : 'Suggest Next Actions'}
        </button>
      </div>

      {error && <p className="mt-4 rounded bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
        {result ? (
          <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">{result}</p>
        ) : (
          <p className="text-sm leading-6 text-gray-500">Run a summary or next-action pass once the room has enough signal.</p>
        )}
      </div>
    </aside>
  );
}
