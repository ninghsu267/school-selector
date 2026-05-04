import { useState, useEffect, useMemo } from 'react';
import { Modal, Input, Tag, Button, Empty, Spin, message } from 'antd';
import { SearchOutlined, PlusOutlined } from '@ant-design/icons';
import type { School } from '../../types';
import { getAllSchools, addApplication, generateId, type ApplicationWithUser, clearSchoolsCache } from '../../lib/api-data';
import { useAuth } from '../../contexts/AuthContext';

interface AddSchoolModalProps {
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
  existingSchoolIds: string[];
}

export default function AddSchoolModal({ open, onClose, onAdded, existingSchoolIds }: AddSchoolModalProps) {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setSearchTerm('');
      setError(null);
      loadSchools();
    }
  }, [open]);

  const loadSchools = async () => {
    setLoading(true);
    setError(null);
    try {
      // Clear cache to force fresh fetch
      clearSchoolsCache();
      const allSchools = await getAllSchools();
      if (!allSchools || allSchools.length === 0) {
        setError('无法加载学校列表，请稍后重试');
      }
      setSchools(allSchools || []);
    } catch (err) {
      console.error('Error loading schools:', err);
      setError('加载学校列表失败');
      setSchools([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter schools using useMemo for better performance and reliability
  const filteredSchools = useMemo(() => {
    const existingIds = new Set(existingSchoolIds || []);
    let result = schools.filter(s => !existingIds.has(s.id));

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(s =>
        s.name && s.name.toLowerCase().includes(term)
      );
    }

    return result;
  }, [searchTerm, schools, existingSchoolIds]);

  const handleAddSchool = async (school: School) => {
    if (!user) {
      message.error('请先登录');
      return;
    }

    setAdding(true);
    try {
      const newApp: ApplicationWithUser = {
        id: generateId(),
        userId: user.id,
        schoolId: school.id,
        schoolName: school.name,
        status: '',
        latestUpdateDate: null,
        applicationMethod: '',
        openGrades: '',
        notes: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await addApplication(newApp);
      message.success(`已添加 ${school.name} 到申请清单`);
      onAdded();
      onClose();
    } catch (error: any) {
      const msg = error?.response?.data?.error || '添加失败';
      message.error(msg);
    }
    setAdding(false);
  };

  const getBandColor = (band: string) => {
    if (band?.startsWith('1')) return 'blue';
    if (band?.startsWith('2')) return 'orange';
    return 'green';
  };

  return (
    <Modal
      title="添加学校到申请清单"
      open={open}
      onCancel={onClose}
      footer={null}
      width={560}
      destroyOnHidden
    >
      <Input
        placeholder="搜索学校名称..."
        prefix={<SearchOutlined />}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        allowClear
        style={{ marginBottom: 16 }}
        autoFocus
      />

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin tip="加载学校列表..." />
        </div>
      ) : error ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <p className="text-red-500">{error}</p>
          <Button onClick={loadSchools} style={{ marginTop: 8 }}>
            重试
          </Button>
        </div>
      ) : filteredSchools.length === 0 ? (
        <Empty
          description={searchTerm.trim() ? '没有找到匹配的学校' : '没有找到可添加的学校'}
        />
      ) : (
        <div style={{ maxHeight: 400, overflow: 'auto' }}>
          <div className="text-gray-500 text-sm mb-2">
            共 {filteredSchools.length} 所学校
          </div>
          {filteredSchools.map((school) => (
            <div
              key={school.id}
              className="flex items-center justify-between py-3 px-2 border-b border-gray-100 hover:bg-gray-50"
            >
              <div className="flex-1 min-w-0 mr-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{school.name}</span>
                  {school.band && (
                    <Tag color={getBandColor(school.band)}>{school.band}</Tag>
                  )}
                  {school.type && <Tag>{school.type}</Tag>}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  {school.district || '-'} · {(school as any).instruction_mode || (school as any).instructionMode || '-'} · {school.gender || '-'}
                </div>
              </div>
              <Button
                type="primary"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => handleAddSchool(school)}
                loading={adding}
              >
                添加
              </Button>
            </div>
          ))}
          {filteredSchools.length > 50 && (
            <div className="text-center text-gray-500 text-sm mt-2 py-2">
              显示前 {filteredSchools.length} 条结果
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
