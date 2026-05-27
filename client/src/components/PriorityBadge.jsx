const priorityClasses = {
  low: 'bg-gray-100 text-gray-700 ring-gray-200',
  medium: 'bg-blue-100 text-blue-700 ring-blue-200',
  high: 'bg-orange-100 text-orange-700 ring-orange-200',
  critical: 'animate-subtle-pulse bg-red-100 text-red-700 ring-red-200'
};

export default function PriorityBadge({ priority }) {
  return (
    <span className={`inline-flex items-center rounded px-2 py-1 text-xs font-semibold capitalize ring-1 ${priorityClasses[priority] || priorityClasses.medium}`}>
      {priority}
    </span>
  );
}
