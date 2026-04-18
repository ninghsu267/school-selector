import { Search, X } from 'lucide-react';
import { BANDS, SCHOOL_TYPES, LANGUAGES, DISTRICTS, GENDERS } from '../../lib/utils';

interface SchoolFiltersProps {
  filters: {
    search: string;
    band: string;
    type: string;
    language: string;
    district: string;
    gender: string;
  };
  onChange: (filters: SchoolFiltersProps['filters']) => void;
}

export default function SchoolFilters({ filters, onChange }: SchoolFiltersProps) {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, search: e.target.value });
  };

  const handleSelectChange = (key: keyof typeof filters, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onChange({
      search: '',
      band: '',
      type: '',
      language: '',
      district: '',
      gender: '',
    });
  };

  const hasFilters = filters.search || filters.band || filters.type || filters.language || filters.district || filters.gender;

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="搜尋學校名稱或地區..."
          value={filters.search}
          onChange={handleSearchChange}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Filter dropdowns */}
      <div className="flex flex-wrap gap-2">
        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
          onChange={(e) => handleSelectChange('band', e.target.value)}
          value={filters.band}
        >
          <option value="">所有 Band</option>
          {BANDS.map(b => <option key={b} value={b}>{b}</option>)}
        </select>

        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
          onChange={(e) => handleSelectChange('type', e.target.value)}
          value={filters.type}
        >
          <option value="">所有類型</option>
          {SCHOOL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
          onChange={(e) => handleSelectChange('language', e.target.value)}
          value={filters.language}
        >
          <option value="">所有教學語言</option>
          {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
        </select>

        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
          onChange={(e) => handleSelectChange('district', e.target.value)}
          value={filters.district}
        >
          <option value="">所有地區</option>
          {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>

        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
          onChange={(e) => handleSelectChange('gender', e.target.value)}
          value={filters.gender}
        >
          <option value="">所有性別</option>
          {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900"
          >
            <X className="w-4 h-4" />
            清除篩選
          </button>
        )}
      </div>
    </div>
  );
}
