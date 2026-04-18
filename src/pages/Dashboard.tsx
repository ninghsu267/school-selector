import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StatsCards from '../components/dashboard/StatsCards';
import QuickActions from '../components/dashboard/QuickActions';
import RecentActivity from '../components/dashboard/RecentActivity';
import { getDashboardStats, getAllApplications, seedSchoolsIfNeeded } from '../lib/db';
import type { DashboardStats, Application } from '../types';

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalTracked: 0,
    pendingSubmission: 0,
    upcomingEvents: 0,
    completed: 0,
    statusBreakdown: {
      '待提交': 0,
      '已提交': 0,
      '待考试': 0,
      '已考试': 0,
      '面试中': 0,
      '已录取': 0,
      '已拒绝': 0,
      '已退出': 0,
    },
  });
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      await seedSchoolsIfNeeded();
      const [statsData, apps] = await Promise.all([
        getDashboardStats(),
        getAllApplications(),
      ]);
      setStats(statsData);
      setApplications(apps);
      setLoading(false);
    }
    loadData();
  }, []);

  const handleAddSchool = () => navigate('/schools');

  const handleExport = () => {
    const data = JSON.stringify(applications, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'applications.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">總覽 Dashboard</h1>
        <QuickActions
          onAddSchool={handleAddSchool}
          onExport={handleExport}
        />
      </div>

      <StatsCards stats={stats} loading={loading} />

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h2 className="text-lg font-semibold mb-4">狀態分佈 Status Breakdown</h2>
          {loading ? (
            <div className="h-48 bg-gray-100 rounded animate-pulse" />
          ) : (
            <div className="space-y-2">
              {Object.entries(stats.statusBreakdown).map(([status, count]) => (
                <div key={status} className="flex items-center gap-2">
                  <div className="w-24 text-sm text-gray-600">{status}</div>
                  <div className="flex-1 h-2 bg-gray-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-blue-500"
                      style={{ width: `${(count / stats.totalTracked) * 100 || 0}%` }}
                    />
                  </div>
                  <div className="w-8 text-sm text-gray-600 text-right">{count}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <RecentActivity applications={applications} />
      </div>
    </div>
  );
}
