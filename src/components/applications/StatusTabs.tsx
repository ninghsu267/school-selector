import { cn } from '../../lib/utils';
import { APPLICATION_STATUSES } from '../../lib/utils';

interface StatusTabsProps {
  activeStatus: string;
  onChange: (status: string) => void;
  counts: Record<string, number>;
}

export default function StatusTabs({ activeStatus, onChange, counts }: StatusTabsProps) {
  const tabs = ['All', ...APPLICATION_STATUSES];

  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      {tabs.map((tab) => {
        const status = tab === 'All' ? '' : tab;
        const count = tab === 'All'
          ? Object.values(counts).reduce((a, b) => a + b, 0)
          : counts[tab] || 0;

        return (
          <button
            key={tab}
            onClick={() => onChange(status)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
              activeStatus === status
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            )}
          >
            {tab === 'All' ? '全部' : tab} ({count})
          </button>
        );
      })}
    </div>
  );
}
