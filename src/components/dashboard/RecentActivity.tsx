import type { Application } from '../../types';
import { formatDateTime } from '../../lib/utils';

interface RecentActivityProps {
  applications: Application[];
}

export default function RecentActivity({ applications }: RecentActivityProps) {
  const recent = applications.slice(0, 10);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold">近期活動</h2>
      </div>
      <div className="divide-y divide-gray-100">
        {recent.length === 0 ? (
          <p className="p-4 text-gray-500 text-center">尚無活動記錄</p>
        ) : (
          recent.map((app) => (
            <div key={app.id} className="p-4 flex items-center justify-between">
              <div>
                <p className="font-medium">{app.schoolName}</p>
                <p className="text-sm text-gray-500">
                  狀態: {app.status}
                </p>
              </div>
              <p className="text-sm text-gray-400">
                {formatDateTime(app.updatedAt)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
