import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import SchoolFilters from '../components/schools/SchoolFilters';
import SchoolTable from '../components/schools/SchoolTable';
import SchoolDetail from '../components/schools/SchoolDetail';
import { getAllSchools, filterSchools, addApplication, getApplicationBySchoolId, getAllApplications, seedSchoolsIfNeeded, reSeedSchools, importApplicationsFromExcel } from '../lib/db';
import type { School, Application } from '../types';
import { generateId } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { Button } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';

export default function Schools() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [isAlreadyTracked, setIsAlreadyTracked] = useState(false);
  const [trackedSchoolIds, setTrackedSchoolIds] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [filters, setFilters] = useState({
    search: '',
    band: [] as string[],
    type: '',
    language: '',
    district: '',
    gender: '',
    openStatus: '',
  });

  // Compute openStatus stats from schools
  const openStatusStats = schools.reduce((acc, school) => {
    const status = school.openStatus || '不设秋季插班';
    const existing = acc.find(s => s.status === status);
    if (existing) {
      existing.count++;
    } else {
      acc.push({ status, count: 1 });
    }
    return acc;
  }, [] as { status: string; count: number }[]);

  // Load tracked school IDs on mount and when refreshKey changes
  useEffect(() => {
    async function loadTrackedSchools() {
      // First ensure schools are seeded
      await seedSchoolsIfNeeded();
      // Then check if we need to import from Excel
      const existingApps = await getAllApplications();
      if (existingApps.length === 0) {
        await importApplicationsFromExcel();
      }
      // Finally load tracked school IDs
      const apps = await getAllApplications();
      setTrackedSchoolIds(apps.map(app => app.schoolId));
    }
    loadTrackedSchools();
  }, [refreshKey]);

  // Handle schoolId query parameter - show school detail if provided
  useEffect(() => {
    async function handleSchoolIdParam() {
      const schoolId = searchParams.get('schoolId');
      if (schoolId && schools.length > 0) {
        const school = schools.find(s => s.id === schoolId);
        if (school) {
          setSelectedSchool(school);
          const existing = await getApplicationBySchoolId(school.id);
          setIsAlreadyTracked(!!existing);
        }
      }
    }
    handleSchoolIdParam();
  }, [searchParams, schools]);

  // Load schools
  useEffect(() => {
    async function loadSchools() {
      setLoading(true);
      if (filters.search || filters.band.length > 0 || filters.type ||
          filters.language || filters.district || filters.gender || filters.openStatus) {
        const results = await filterSchools(filters);
        setSchools(results);
      } else {
        const all = await getAllSchools();
        setSchools(all);
      }
      setLoading(false);
    }
    loadSchools();
  }, [filters, refreshKey]);

  const handleRefreshSchools = async () => {
    setLoading(true);
    await reSeedSchools();
    const all = await getAllSchools();
    setSchools(all);
    setLoading(false);
    alert('学校数据已刷新！');
  };

  const handleSelectSchool = async (school: School) => {
    setSelectedSchool(school);
    const existing = await getApplicationBySchoolId(school.id);
    setIsAlreadyTracked(!!existing);
  };

  const handleAddToTracking = async (school: School) => {
    const existing = await getApplicationBySchoolId(school.id);
    if (existing) {
      alert('此学校已在申请清单中！');
      return;
    }

    const newApp: Application = {
      id: generateId(),
      schoolId: school.id,
      schoolName: school.name,
      status: '待提交',
      submitDate: null,
      examDate: null,
      interviewDate: null,
      applicationMethod: '',
      openGrades: '',
      notes: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await addApplication(newApp);
    setSelectedSchool(null);
    setTrackedSchoolIds(prev => [...prev, school.id]);
    setRefreshKey(k => k + 1); // Trigger refresh
    window.dispatchEvent(new Event('refresh-news'));
    alert('已加入申请清单！');
  };

  const handlePickFromTable = async (school: School) => {
    await handleAddToTracking(school);
  };

  return (
    <div className="space-y-6">
      {selectedSchool ? (
        <SchoolDetail
          school={selectedSchool}
          onClose={() => setSelectedSchool(null)}
          onAddToTracking={() => handleAddToTracking(selectedSchool)}
          isAlreadyTracked={isAlreadyTracked}
        />
      ) : (
        <>
          <div className="flex items-center justify-between sticky top-0 bg-gray-50 z-10 py-4 -mt-6 -mx-8 px-8 mb-4 border-b border-gray-200">
            <h1 className="text-2xl font-bold">学校库 Schools Database</h1>
            <div className="flex items-center gap-4">
              <Button
                icon={<ReloadOutlined />}
                onClick={handleRefreshSchools}
                size="small"
              >
                刷新数据
              </Button>
              <button
                onClick={() => navigate('/dashboard')}
                className="text-teal-600 text-sm font-medium"
              >
                查看申请清单 ({trackedSchoolIds.length})
              </button>
              <p className="text-gray-500">{schools.length} 间学校</p>
            </div>
          </div>

          <div className="sticky top-[73px] bg-gray-50 z-9 py-4 -mx-8 px-8 mb-4 border-b border-gray-200">
            <SchoolFilters filters={filters} onChange={setFilters} openStatusStats={openStatusStats} />
          </div>

          <SchoolTable
            schools={schools}
            onSelect={handleSelectSchool}
            onPick={handlePickFromTable}
            loading={loading}
            trackedSchoolIds={trackedSchoolIds}
          />
        </>
      )}
    </div>
  );
}
