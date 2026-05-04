import { useState, useEffect } from 'react';
import { X, FileText, RotateCcw, Plus, Trash2, Edit3 } from 'lucide-react';
import { getApplicationLogs, type ApplicationLog } from '../../lib/api-data';

interface ApplicationLogModalProps {
  applicationId: string;
  schoolName: string;
  onClose: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  status: '狀態',
  applicationMethod: '申請方式',
  openGrades: '開放年級',
  notes: '備註',
  latestUpdateDate: '更新日期',
};

const ACTION_CONFIG: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  created: { icon: <Plus className="w-4 h-4" />, color: 'bg-green-500', label: '創建申請' },
  status_changed: { icon: <RotateCcw className="w-4 h-4" />, color: 'bg-blue-500', label: '狀態更新' },
  field_updated: { icon: <Edit3 className="w-4 h-4" />, color: 'bg-amber-500', label: '資料更新' },
  deleted: { icon: <Trash2 className="w-4 h-4" />, color: 'bg-red-500', label: '刪除申請' },
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-HK', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '剛剛';
  if (minutes < 60) return `${minutes} 分鐘前`;
  if (hours < 24) return `${hours} 小時前`;
  if (days < 7) return `${days} 天前`;

  return date.toLocaleDateString('zh-HK', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function groupLogsByDate(logs: ApplicationLog[]): Record<string, ApplicationLog[]> {
  const groups: Record<string, ApplicationLog[]> = {};
  for (const log of logs) {
    const dateKey = new Date(log.createdAt).toDateString();
    if (!groups[dateKey]) groups[dateKey] = [];
    groups[dateKey].push(log);
  }
  return groups;
}

function renderLogContent(log: ApplicationLog): React.ReactNode {
  const config = ACTION_CONFIG[log.action];

  if (log.action === 'created') {
    return (
      <>
        <span className="font-medium text-gray-900">創建了申請</span>
        <span className="text-gray-500"> · {log.newValue}</span>
      </>
    );
  }

  if (log.action === 'deleted') {
    return (
      <>
        <span className="font-medium text-gray-900">刪除了申請</span>
        <span className="text-gray-500"> · {log.oldValue}</span>
      </>
    );
  }

  if (log.action === 'status_changed') {
    return (
      <>
        <span className="font-medium text-gray-900">狀態變更</span>
        {' '}
        <span className="text-gray-400 line-through">{log.oldValue || '（空）'}</span>
        {' → '}
        <span className="text-teal-600 font-medium">{log.newValue}</span>
      </>
    );
  }

  if (log.action === 'field_updated') {
    const fieldLabel = FIELD_LABELS[log.fieldName || ''] || log.fieldName;
    return (
      <>
        <span className="font-medium text-gray-900">更新了 {fieldLabel}</span>
        <div className="mt-1 text-sm">
          <span className="text-gray-400 line-through">{log.oldValue || '（空）'}</span>
          {' → '}
          <span className="text-teal-600 font-medium">{log.newValue || '（空）'}</span>
        </div>
      </>
    );
  }

  return <span className="text-gray-600">{config?.label || log.action}</span>;
}

export default function ApplicationLogModal({ applicationId, schoolName, onClose }: ApplicationLogModalProps) {
  const [logs, setLogs] = useState<ApplicationLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, [applicationId]);

  const loadLogs = async () => {
    setLoading(true);
    const data = await getApplicationLogs(applicationId);
    setLogs(data);
    setLoading(false);
  };

  const groupedLogs = groupLogsByDate(logs);
  const sortedDates = Object.keys(groupedLogs).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-teal-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">操作日誌</h3>
              <p className="text-xs text-gray-500">{schoolName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse flex gap-3">
                  <div className="w-8 h-8 bg-gray-200 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>暫無操作記錄</p>
            </div>
          ) : (
            <div className="space-y-6">
              {sortedDates.map((dateKey) => {
                const dateLogs = groupedLogs[dateKey];
                const firstLog = dateLogs[0];
                return (
                  <div key={dateKey}>
                    {/* Date header */}
                    <div className="flex items-center justify-center mb-4">
                      <div className="text-xs text-gray-400 font-medium bg-gray-50 px-3 py-1 rounded-full">
                        {formatDate(firstLog.createdAt)}
                      </div>
                    </div>

                    {/* Log entries */}
                    <div className="space-y-4">
                      {dateLogs.map((log) => {
                        const config = ACTION_CONFIG[log.action];
                        return (
                          <div key={log.id} className="flex gap-3">
                            {/* Avatar icon */}
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${config?.color || 'bg-gray-400'}`}>
                              <span className="text-white">{config?.icon}</span>
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="text-sm">{renderLogContent(log)}</div>
                              <p className="text-xs text-gray-400 mt-1">{formatTime(log.createdAt)}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
