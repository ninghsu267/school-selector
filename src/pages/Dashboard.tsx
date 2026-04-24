import { useState, useEffect } from 'react';
import { Input, Button } from 'antd';
import { SearchOutlined, PlusOutlined } from '@ant-design/icons';
import StatsCards from '../components/dashboard/StatsCards';
import NewsSection from '../components/dashboard/NewsSection';
import {
  getDashboardStats,
  getApplicationsByUser,
  getAllSchools,
  initializeDatabase,
  updateApplication,
  deleteApplication,
  type ApplicationWithUser,
} from '../../lib/db-new';
import { useAuth } from '../contexts/AuthContext';
import type { School } from '../types';
import ApplicationTable from '../components/applications/ApplicationTable';
import ApplicationEdit from '../components/applications/ApplicationEdit';
import AddSchoolModal from '../components/applications/AddSchoolModal';

// Status priority for sorting: lower number = higher priority
const STATUS_PRIORITY: Record<string, number> = {
  '待考试': 1,
  '已考试': 2,
  '面试中': 3,
  '已录取': 4,
  '已拒绝': 5,
  '已退出': 6,
  '已提交': 7,
  '待提交': 8,
};

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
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
  const [applications, setApplications] = useState<ApplicationWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingApp, setEditingApp] = useState<ApplicationWithUser | null>(null);
  const [schoolsMap, setSchoolsMap] = useState<Map<string, School>>(new Map());
  const [searchTerm, setSearchTerm] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Filter applications by search term
  const filteredApplications = searchTerm
    ? (applications || []).filter(app =>
        app?.schoolName?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : applications || [];

  const loadApplications = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      await initializeDatabase();

      const [statsData, apps, schools] = await Promise.all([
        getDashboardStats(user.id),
        getApplicationsByUser(user.id),
        getAllSchools(),
      ]);

      // Create schools map for quick lookup
      const schoolsMapObj = new Map<string, School>();
      (schools || []).forEach(school => schoolsMapObj.set(school.id, school));
      setSchoolsMap(schoolsMapObj);
      setStats(statsData || stats);
      setApplications((apps || []).sort((a, b) => {
        const priorityA = STATUS_PRIORITY[a.status] || 99;
        const priorityB = STATUS_PRIORITY[b.status] || 99;
        if (priorityA !== priorityB) return priorityA - priorityB;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      }));
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleSave = async (updatedApp: ApplicationWithUser) => {
    await updateApplication(updatedApp);
    await loadApplications();
    window.dispatchEvent(new Event('refresh-news'));
  };

  const handleDelete = async (app: ApplicationWithUser) => {
    if (confirm('确定要从申请清单中移除此学校吗？')) {
      await deleteApplication(app.id);
      await loadApplications();
      window.dispatchEvent(new Event('refresh-news'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">总览 Dashboard</h1>
      </div>

      <StatsCards stats={stats} loading={loading} />

      {/* Main Content - Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - My Applications (2/3) */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col" style={{ maxHeight: 'calc(100vh - 300px)' }}>
          <div className="bg-white p-4 border-b border-gray-200 flex items-center justify-between rounded-t-lg shrink-0 sticky top-0 z-10">
            <h2 className="text-lg font-semibold">我的申请 My Applications</h2>
            <div className="flex items-center gap-4">
              <p className="text-gray-500 text-sm">{filteredApplications.length} 项申请</p>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setAddModalOpen(true)}
              >
                添加
              </Button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="p-4 border-b border-gray-200 shrink-0 sticky top-[73px] z-10 bg-white">
            <Input
              placeholder="搜索学校名称..."
              prefix={<SearchOutlined />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              allowClear
              style={{ maxWidth: 300 }}
            />
          </div>

          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="p-4">
                <div className="h-48 bg-gray-100 rounded-lg animate-pulse" />
              </div>
            ) : (
              <ApplicationTable
                applications={filteredApplications}
                onEdit={(app) => setEditingApp(app)}
                onDelete={handleDelete}
                schoolsMap={schoolsMap}
              />
            )}
          </div>
        </div>

        {/* Right Column - News Section (1/3) */}
        <div className="lg:col-span-1">
          <NewsSection />
        </div>
      </div>

      {editingApp && (
        <ApplicationEdit
          application={editingApp}
          onSave={handleSave}
          onClose={() => setEditingApp(null)}
        />
      )}

      <AddSchoolModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdded={loadApplications}
        existingSchoolIds={(applications || []).map(app => app.schoolId)}
      />
    </div>
  );
}
