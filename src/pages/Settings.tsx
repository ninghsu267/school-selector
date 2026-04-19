import { useState } from 'react';
import { clearAllData, getAllSchools, getAllApplications } from '../lib/db';
import { Trash2, Download, Database } from 'lucide-react';

export default function Settings() {
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleExport = async () => {
    try {
      const [schools, applications] = await Promise.all([
        getAllSchools(),
        getAllApplications(),
      ]);

      const data = {
        schools,
        applications,
        exportedAt: new Date().toISOString(),
        version: '1.0.0'
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `school-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', '资料导出成功！');
    } catch {
      showMessage('error', '导出失败，请稍后再试。');
    }
  };

  const handleClearData = async () => {
    const confirmed = confirm(
      '确定要清除所有资料吗？\n\n此操作将删除所有学校资料和申请记录，无法复原。'
    );

    if (confirmed) {
      const doubleConfirm = confirm(
        '⚠️ 最后确认 ⚠️\n\n您真的要删除所有资料吗？此操作不可逆！'
      );

      if (doubleConfirm) {
        try {
          await clearAllData();
          showMessage('success', '所有资料已清除。重新整理页面将重新载入学校资料。');
        } catch {
          showMessage('error', '清除失败，请稍后再试。');
        }
      }
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">设置 Settings</h1>

      {message && (
        <div
          className={`p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-2">资料管理 Data Management</h2>
          <p className="text-sm text-gray-500 mb-4">
            导出资料以备份，或清除所有资料重新开始。
          </p>

          <div className="flex gap-3">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              导出所有资料
            </button>

            <button
              onClick={handleClearData}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              清除所有资料
            </button>
          </div>
        </div>

        <div className="pt-6 border-t">
          <h2 className="text-lg font-semibold mb-2">资料储存 Storage</h2>
          <div className="flex items-start gap-3 text-sm text-gray-600">
            <Database className="w-5 h-5 text-gray-400 mt-0.5" />
            <div>
              <p>所有资料储存于浏览器的 IndexedDB 中。</p>
              <p className="mt-1">资料仅存在于本机，不会上传至云端。</p>
              <p className="mt-1">清除浏览器资料将会删除所有记录。</p>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t">
          <h2 className="text-lg font-semibold mb-2">关于 About</h2>
          <div className="text-sm text-gray-600 space-y-1">
            <p><strong>升学追踪 School Application Tracker</strong></p>
            <p>版本 Version: 1.0.0</p>
            <p className="mt-2">个人学校申请追踪系统</p>
            <p>Personal school application tracking system</p>
          </div>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <h3 className="font-medium text-amber-800 mb-1">💡 使用提示 Tips</h3>
        <ul className="text-sm text-amber-700 space-y-1">
          <li>• 建议定期导出资料以备份</li>
          <li>• 学校资料来源：教育局及各学校官方网站</li>
          <li>• 申请状态更新后会自动排序至最上方</li>
        </ul>
      </div>
    </div>
  );
}
