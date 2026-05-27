const statusClasses = {
  open: 'bg-rose-100 text-rose-700 ring-rose-200',
  investigating: 'bg-amber-100 text-amber-800 ring-amber-200',
  resolved: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  closed: 'bg-gray-900 text-white ring-gray-900'
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded px-2 py-1 text-xs font-semibold capitalize ring-1 ${statusClasses[status] || statusClasses.open}`}>
      {status}
    </span>
  );
}
