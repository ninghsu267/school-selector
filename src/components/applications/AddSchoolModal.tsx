import { useState, useEffect } from 'react';
import { Modal, Input, List, Tag, Button, Empty, Spin, message } from 'antd';
import { SearchOutlined, PlusOutlined } from '@ant-design/icons';
import type { School } from '../../types';
import { getAllSchools, addApplication, generateId, type ApplicationWithUser } from '../../../lib/db-new';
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
  const [filteredSchools, setFilteredSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (open) {
      loadSchools();
    }
  }, [open]);

  useEffect(() => {
    const existingIds = existingSchoolIds || [];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      setFilteredSchools(
        schools.filter(s =>
          s.name.toLowerCase().includes(term) &&
          !existingIds.includes(s.id)
        )
      );
    } else {
      setFilteredSchools(schools.filter(s => !existingIds.includes(s.id)));
    }
  }, [searchTerm, schools, existingSchoolIds]);

  const loadSchools = async () => {
    setLoading(true);
    const allSchools = await getAllSchools();
    setSchools(allSchools);
    setLoading(false);
  };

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
      message.success(`已添加 ${school.name} 到申请清单`);
      setSearchTerm('');
      onAdded();
      onClose();
    } catch (error) {
      message.error('添加失败');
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
      width={500}
      destroyOnClose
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
          <Spin />
        </div>
      ) : filteredSchools.length === 0 ? (
        <Empty description="没有找到可添加的学校" />
      ) : (
        <List
          dataSource={filteredSchools.slice(0, 20)}
          renderItem={(school) => (
            <List.Item
              actions={[
                <Button
                  type="primary"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() => handleAddSchool(school)}
                  loading={adding}
                >
                  添加
                </Button>
              ]}
            >
              <List.Item.Meta
                title={
                  <div className="flex items-center gap-2">
                    <span>{school.name}</span>
                    {school.band && (
                      <Tag color={getBandColor(school.band)}>{school.band}</Tag>
                    )}
                    {school.type && <Tag>{school.type}</Tag>}
                  </div>
                }
                description={
                  <div className="text-sm text-gray-500">
                    {school.district} · {school.instructionMode} · {school.gender}
                  </div>
                }
              />
            </List.Item>
          )}
          style={{ maxHeight: 400, overflow: 'auto' }}
        />
      )}

      {filteredSchools.length > 20 && (
        <div className="text-center text-gray-500 text-sm mt-2">
          显示前20条结果，请使用搜索筛选
        </div>
      )}
    </Modal>
  );
}
