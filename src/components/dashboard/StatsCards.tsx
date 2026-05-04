import type { DashboardStats } from '../../types';
import { FileTextOutlined } from '@ant-design/icons';

interface StatsCardsProps {
  stats: DashboardStats;
  loading: boolean;
  activeStatus: string | null;
  onStatusClick: (status: string | null) => void;
}

const STATUS_CONFIG: { key: string | null; label: string; color: string; bgColor: string; borderColor: string; icon?: React.ReactNode }[] = [
  { key: null, label: '总申请数', color: '#14b8a6', bgColor: '#f0fdfa', borderColor: '#99f6e4', icon: <FileTextOutlined /> },
  { key: '面试中', label: '面试中', color: '#13c2c2', bgColor: '#e6fffb', borderColor: '#87e8de' },
  { key: '待考试', label: '待考试', color: '#fa8c16', bgColor: '#fff7e6', borderColor: '#ffd591' },
  { key: '待提交', label: '待提交', color: '#8c8c8c', bgColor: '#f5f5f5', borderColor: '#d9d9d9' },
  { key: '已考试', label: '已考试', color: '#722ed1', bgColor: '#f9f0ff', borderColor: '#d3adf7' },
  { key: '已提交', label: '已提交', color: '#1890ff', bgColor: '#e6f7ff', borderColor: '#91d5ff' },
  { key: '已录取', label: '已录取', color: '#52c41a', bgColor: '#f6ffed', borderColor: '#b7eb8f' },
  { key: '已拒绝', label: '已拒绝', color: '#f5222d', bgColor: '#fff1f0', borderColor: '#ffa39e' },
  { key: '已退出', label: '已退出', color: '#8c8c8c', bgColor: '#f5f5f5', borderColor: '#d9d9d9' },
];

export default function StatsCards({ stats, loading, activeStatus, onStatusClick }: StatsCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-3 lg:grid-cols-9 gap-3">
        {STATUS_CONFIG.map((s) => (
          <div key={s.label} className="h-20 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  const visibleConfig = STATUS_CONFIG.filter((status) => {
    if (status.key === null) return true; // always show total
    return (stats.statusBreakdown[status.key] || 0) > 0;
  });

  return (
    <div className="grid grid-cols-3 lg:grid-cols-9 gap-3">
      {visibleConfig.map((status) => {
        const count = status.key === null
          ? stats.totalTracked
          : (stats.statusBreakdown[status.key] || 0);
        const isActive = activeStatus === status.key;

        return (
          <div
            key={status.label}
            onClick={() => onStatusClick(isActive ? null : status.key)}
            className={`
              cursor-pointer rounded-lg border-2 p-3 text-center transition-all duration-200
              ${isActive
                ? 'shadow-md scale-105'
                : 'hover:shadow-sm hover:scale-[1.02]'
              }
            `}
            style={{
              backgroundColor: isActive ? status.bgColor : '#fff',
              borderColor: isActive ? status.borderColor : '#f0f0f0',
            }}
          >
            <div className="flex items-center justify-center gap-1 mb-1">
              {status.icon && (
                <span style={{ color: status.color, fontSize: 12 }}>{status.icon}</span>
              )}
              <div
                className="text-xs font-medium"
                style={{ color: status.color }}
              >
                {status.label}
              </div>
            </div>
            <div
              className="text-2xl font-bold"
              style={{ color: isActive ? status.color : '#262626' }}
            >
              {count}
            </div>
            {isActive && (
              <div
                className="text-[10px] mt-1 font-medium"
                style={{ color: status.color }}
              >
                已筛选
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
