import type { Application } from '../../types';
import { getStatusColor, formatDate } from '../../lib/utils';
import { Pencil, Trash2 } from 'lucide-react';

interface ApplicationCardProps {
  application: Application;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ApplicationCard({ application, onEdit, onDelete }: ApplicationCardProps) {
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
            onClick={onEdit}
            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
        <div>
          <span className="text-gray-500">提交日期</span>
          <p className="font-medium">{formatDate(application.submitDate)}</p>
        </div>
        <div>
          <span className="text-gray-500">考试日期</span>
          <p className="font-medium">{formatDate(application.examDate)}</p>
        </div>
        <div>
          <span className="text-gray-500">面试日期</span>
          <p className="font-medium">{formatDate(application.interviewDate)}</p>
        </div>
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
