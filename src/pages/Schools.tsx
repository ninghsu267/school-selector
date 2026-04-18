import { useState, useEffect } from 'react';
import SchoolFilters from '../components/schools/SchoolFilters';
import SchoolTable from '../components/schools/SchoolTable';
import SchoolDetail from '../components/schools/SchoolDetail';
import { getAllSchools, filterSchools, addApplication, getApplicationBySchoolId } from '../lib/db';
import type { School, Application } from '../types';
import { generateId } from '../lib/utils';

export default function Schools() {
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [isAlreadyTracked, setIsAlreadyTracked] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    band: '',
    type: '',
    language: '',
    district: '',
    gender: '',
  });

  // Load schools based on filters
  useEffect(() => {
    async function loadSchools() {
      setLoading(true);
      if (filters.search || filters.band || filters.type ||
          filters.language || filters.district || filters.gender) {
        const results = await filterSchools(filters);
        setSchools(results);
      } else {
        const all = await getAllSchools();
        setSchools(all);
      }
      setLoading(false);
    }
    loadSchools();
  }, [filters]);

  const handleSelectSchool = async (school: School) => {
    setSelectedSchool(school);
    const existing = await getApplicationBySchoolId(school.id);
    setIsAlreadyTracked(!!existing);
  };

  const handleAddToTracking = async (school: School) => {
    const existing = await getApplicationBySchoolId(school.id);
    if (existing) {
      alert('此學校已在追蹤清單中！');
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
    alert('已加入追蹤清單！');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">學校庫 Schools Database</h1>
        <p className="text-gray-500">{schools.length} 間學校</p>
      </div>

      <SchoolFilters filters={filters} onChange={setFilters} />

      <SchoolTable
        schools={schools}
        onSelect={handleSelectSchool}
        loading={loading}
      />

      {selectedSchool && (
        <SchoolDetail
          school={selectedSchool}
          onClose={() => setSelectedSchool(null)}
          onAddToTracking={() => handleAddToTracking(selectedSchool)}
          isAlreadyTracked={isAlreadyTracked}
        />
      )}
    </div>
  );
}
