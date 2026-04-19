import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StatsCards from '../components/dashboard/StatsCards';
import QuickActions from '../components/dashboard/QuickActions';
import { getDashboardStats, getAllApplications, seedSchoolsIfNeeded, updateApplication, deleteApplication } from '../lib/db';
import type { DashboardStats, Application } from '../types';
import ApplicationCard from '../components/applications/ApplicationCard';
import ApplicationEdit from '../components/applications/ApplicationEdit';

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
  const [editingApp, setEditingApp] = useState<Application | null>(null);

  const loadApplications = async () => {
    await seedSchoolsIfNeeded();
    const [statsData, apps] = await Promise.all([
      getDashboardStats(),
      getAllApplications(),
    ]);
    setStats(statsData);
    setApplications(apps.sort((a, b) => b.updatedAt - a.updatedAt));
    setLoading(false);
  };

  useEffect(() => {
    loadApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const handleSave = async (updatedApp: Application) => {
    await updateApplication(updatedApp);
    await loadApplications();
  };

  const handleDelete = async (id: string) => {
    if (confirm('确定要从追踪清单中移除此学校吗？')) {
      await deleteApplication(id);
      await loadApplications();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">总览 Dashboard</h1>
        <QuickActions
          onAddSchool={handleAddSchool}
          onExport={handleExport}
        />
      </div>

      <StatsCards stats={stats} loading={loading} />

      {/* Application Tracking List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold">我的申请 My Applications</h2>
          <p className="text-gray-500 text-sm">{applications.length} 项申请</p>
        </div>

        {loading ? (
          <div className="p-4 grid grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-40 bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : applications.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p>尚无申请记录</p>
            <p className="text-sm mt-2">前往「学校库」新增学校至追踪清单</p>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-2 gap-4">
            {applications.map((app) => (
              <ApplicationCard
                key={app.id}
                application={app}
                onEdit={() => setEditingApp(app)}
                onDelete={() => handleDelete(app.id)}
              />
            ))}
          </div>
        )}
      </div>

      {editingApp && (
        <ApplicationEdit
          application={editingApp}
          onSave={handleSave}
          onClose={() => setEditingApp(null)}
        />
      )}
    </div>
  );
}
