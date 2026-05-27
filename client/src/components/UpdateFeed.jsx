function formatTimestamp(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(value));
}

export default function UpdateFeed({ updates }) {
  if (!updates.length) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">
        No updates posted yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {updates.map((update) => (
        <article key={update.id} className="animate-fade-in rounded-lg border border-gray-200 border-l-4 border-l-blue-500 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-gray-950">{update.author_name}</h3>
            <time className="text-xs font-medium text-gray-500">{formatTimestamp(update.created_at)}</time>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">{update.message}</p>
        </article>
      ))}
    </div>
  );
}
