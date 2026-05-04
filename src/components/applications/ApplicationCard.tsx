import type { Application } from '../../types';
import { getStatusColor, formatDate } from '../../lib/utils';
import { Pencil, Trash2, ScrollText } from 'lucide-react';

interface ApplicationCardProps {
  application: Application;
  onEdit: () => void;
  onDelete: () => void;
  onViewLog: () => void;
}

export default function ApplicationCard({ application, onEdit, onDelete, onViewLog }: ApplicationCardProps) {
  return (
    <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="font-semibold text-lg">{application.schoolName}</h3>
          <span className={`inline-block px-2 py-1 rounded text-xs font-medium border ${getStatusColor(application.status)}`}>
            {application.status}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onViewLog}
            className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors border border-gray-300 bg-white"
            title="日誌"
          >
            <ScrollText className="w-5 h-5" />
          </button>
          <button
            onClick={onEdit}
            className="p-2 text-teal-600 hover:bg-teal-100 rounded-lg transition-colors border border-teal-200 bg-white"
            title="編輯"
          >
            <Pencil className="w-5 h-5" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors border border-red-200 bg-white"
            title="刪除"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="mt-4 text-sm">
        <span className="text-gray-500">最近里程碑</span>
        <p className="font-medium">{formatDate(application.latestUpdateDate)}</p>
      </div>

      {application.applicationMethod && (
        <div className="mt-3 text-sm">
          <span className="text-gray-500">申请方式：</span>
          <span className="font-medium">{application.applicationMethod}</span>
        </div>
      )}

      {application.notes && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-sm text-gray-500">备注：</p>
          <p className="text-sm">{application.notes}</p>
        </div>
      )}
    </div>
  );
}
