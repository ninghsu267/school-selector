import { useState, useEffect } from 'react';
import StatusTabs from '../components/applications/StatusTabs';
import ApplicationCard from '../components/applications/ApplicationCard';
import ApplicationEdit from '../components/applications/ApplicationEdit';
import ApplicationLogModal from '../components/applications/ApplicationLogModal';
import { getApplicationsByUser, updateApplication, deleteApplication, type ApplicationWithUser } from '../lib/api-data';
import { APPLICATION_STATUSES } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';

export default function Applications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<ApplicationWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState('');
  const [editingApp, setEditingApp] = useState<ApplicationWithUser | null>(null);
  const [viewingLogApp, setViewingLogApp] = useState<ApplicationWithUser | null>(null);

  // Load applications from API
  const loadApplications = async () => {
    if (!user) return;
    const apps = await getApplicationsByUser(user.id);
    // Sort by updatedAt descending
    setApplications(apps.sort((a, b) => b.updatedAt - a.updatedAt));
    setLoading(false);
  };

  // Initial load
  useEffect(() => {
    loadApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const filteredApps = activeStatus
    ? applications.filter((app) => app.status === activeStatus)
    : applications;

  const statusCounts = APPLICATION_STATUSES.reduce((acc, status) => {
    acc[status] = applications.filter((app) => app.status === status).length;
    return acc;
  }, {} as Record<string, number>);

  const handleSave = async (updatedApp: ApplicationWithUser) => {
    await updateApplication(updatedApp);
    await loadApplications();
  };

  const handleDelete = async (id: string) => {
    if (confirm('確定要從追蹤清單中移除此學校嗎？')) {
      await deleteApplication(id);
      await loadApplications();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">報名追蹤 My Applications</h1>
        <p className="text-gray-500">{filteredApps.length} 項申請</p>
      </div>

      <StatusTabs
        activeStatus={activeStatus}
        onChange={setActiveStatus}
        counts={statusCounts}
      />

      {loading ? (
        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p>尚無申請記錄</p>
          <p className="text-sm mt-2">前往「學校庫」新增學校至追蹤清單</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {filteredApps.map((app) => (
            <ApplicationCard
              key={app.id}
              application={app}
              onEdit={() => setEditingApp(app)}
              onDelete={() => handleDelete(app.id)}
              onViewLog={() => setViewingLogApp(app)}
            />
          ))}
        </div>
      )}

      {editingApp && (
        <ApplicationEdit
          application={editingApp}
          onSave={handleSave}
          onClose={() => setEditingApp(null)}
        />
      )}

      {viewingLogApp && (
        <ApplicationLogModal
          applicationId={viewingLogApp.id}
          schoolName={viewingLogApp.schoolName}
          onClose={() => setViewingLogApp(null)}
        />
      )}
    </div>
  );
}
