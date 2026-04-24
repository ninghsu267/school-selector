import { Input, Select, Space, Button, Tag } from 'antd';
import { SearchOutlined, ClearOutlined } from '@ant-design/icons';
import { BANDS, SCHOOL_TYPES, LANGUAGES, DISTRICTS, GENDERS } from '../../lib/utils';

interface SchoolFiltersProps {
  filters: {
    search: string;
    band: string[];
    type: string;
    language: string;
    district: string;
    gender: string;
    openStatus: string;
  };
  onChange: (filters: SchoolFiltersProps['filters']) => void;
  openStatusStats?: { status: string; count: number }[];
}

const OPEN_STATUS_OPTIONS = [
  { value: '已開放', label: '已開放' },
  { value: '暂未開放', label: '暂未開放' },
  { value: '已截止', label: '已截止' },
  { value: '不设秋季插班', label: '不设秋季插班' },
];

export default function SchoolFilters({ filters, onChange, openStatusStats = [] }: SchoolFiltersProps) {
  const handleSelectChange = (key: keyof typeof filters, value: string | string[]) => {
    if (key === 'band') {
      onChange({ ...filters, [key]: value as string[] });
    } else {
      onChange({ ...filters, [key]: (value as string) || '' });
    }
  };

  const clearFilters = () => {
    onChange({
      search: '',
      band: [],
      type: '',
      language: '',
      district: '',
      gender: '',
      openStatus: '',
    });
  };

  const hasFilters = filters.search || filters.band.length > 0 || filters.type || filters.language || filters.district || filters.gender || filters.openStatus;

  const selectStyle = { width: 180 };

  // Build openStatus options with counts
  const openStatusOptions = OPEN_STATUS_OPTIONS.map(opt => {
    const stat = openStatusStats.find(s => s.status === opt.value);
    return {
      value: opt.value,
      label: (
        <span>
          {opt.label}
          {stat && <Tag color="default" style={{ marginLeft: 8 }}>{stat.count}</Tag>}
        </span>
      ),
    };
  });

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Input
        placeholder="搜索学校名称或地区..."
        prefix={<SearchOutlined />}
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        allowClear
      />

      <Space wrap>
        <Select
          mode="multiple"
          placeholder="所有 Band"
          style={selectStyle}
          allowClear
          value={filters.band}
          onChange={(value) => handleSelectChange('band', value || [])}
          options={BANDS.map(b => ({ value: b, label: b }))}
          maxTagCount={2}
        />

        <Select
          placeholder="所有类型"
          style={selectStyle}
          allowClear
          value={filters.type || undefined}
          onChange={(value) => handleSelectChange('type', value || '')}
          options={SCHOOL_TYPES.map(t => ({ value: t, label: t }))}
        />

        <Select
          placeholder="所有教学语言"
          style={selectStyle}
          allowClear
          value={filters.language || undefined}
          onChange={(value) => handleSelectChange('language', value || '')}
          options={LANGUAGES.map(l => ({ value: l, label: l }))}
        />

        <Select
          placeholder="所有地区"
          style={selectStyle}
          allowClear
          value={filters.district || undefined}
          onChange={(value) => handleSelectChange('district', value || '')}
          options={DISTRICTS.map(d => ({ value: d, label: d }))}
        />

        <Select
          placeholder="所有性别"
          style={selectStyle}
          allowClear
          value={filters.gender || undefined}
          onChange={(value) => handleSelectChange('gender', value || '')}
          options={GENDERS.map(g => ({ value: g, label: g }))}
        />

        <Select
          placeholder="开放情况"
          style={{ width: 200 }}
          allowClear
          value={filters.openStatus || undefined}
          onChange={(value) => handleSelectChange('openStatus', value || '')}
          options={openStatusOptions}
        />

        {hasFilters && (
          <Button icon={<ClearOutlined />} onClick={clearFilters}>
            清除筛选
          </Button>
        )}
      </Space>
    </Space>
  );
}
