import { useState } from 'react';
import type { Application, ApplicationStatus } from '../../types';
import { APPLICATION_STATUSES } from '../../lib/utils';
import { X } from 'lucide-react';

interface ApplicationEditProps {
  application: Application;
  onSave: (application: Application) => void;
  onClose: () => void;
}

export default function ApplicationEdit({ application, onSave, onClose }: ApplicationEditProps) {
  const [app, setApp] = useState<Application>({ ...application });

  const handleChange = (field: keyof Application, value: string | null) => {
    setApp({ ...app, [field]: value });
  };

  const handleSave = () => {
    onSave({ ...app, updatedAt: Date.now() });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
          <h2 className="text-xl font-bold">编辑申请</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="text-lg font-medium text-gray-700 pb-2 border-b">
            {app.schoolName}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
            <select
              value={app.status}
              onChange={(e) => handleChange('status', e.target.value as ApplicationStatus)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">提交日期</label>
              <input
                type="date"
                value={app.submitDate || ''}
                onChange={(e) => handleChange('submitDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">考试日期</label>
              <input
                type="date"
                value={app.examDate || ''}
                onChange={(e) => handleChange('examDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">面试日期</label>
              <input
                type="date"
                value={app.interviewDate || ''}
                onChange={(e) => handleChange('interviewDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">申请方式</label>
            <input
              type="text"
              value={app.applicationMethod}
              onChange={(e) => handleChange('applicationMethod', e.target.value)}
              placeholder="例如：可线上、需到校"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">开放年级</label>
            <input
              type="text"
              value={app.openGrades}
              onChange={(e) => handleChange('openGrades', e.target.value)}
              placeholder="例如：F1, F2, F3"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
            <textarea
              value={app.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              rows={4}
              placeholder="添加备注..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="p-4 border-t flex justify-end gap-3 sticky bottom-0 bg-white">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            保存变更
          </button>
        </div>
      </div>
    </div>
  );
}
