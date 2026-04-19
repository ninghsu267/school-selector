import { Plus, Download } from 'lucide-react';

interface QuickActionsProps {
  onAddSchool: () => void;
  onExport: () => void;
}

export default function QuickActions({ onAddSchool, onExport }: QuickActionsProps) {
  return (
    <div className="flex gap-3">
      <button
        onClick={onAddSchool}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        <Plus className="w-4 h-4" />
        新增学校
      </button>
      <button
        onClick={onExport}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
      >
        <Download className="w-4 h-4" />
        导出资料
      </button>
    </div>
  );
}
