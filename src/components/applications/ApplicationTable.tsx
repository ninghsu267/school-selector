import { Table, Button, Tag, Space, Popconfirm } from 'antd';
import { EditOutlined, DeleteOutlined, FileTextOutlined } from '@ant-design/icons';
import type { School } from '../../types';
import type { ApplicationWithUser } from '../../lib/api-data';
import { formatDate } from '../../lib/utils';

interface ApplicationTableProps {
  applications: ApplicationWithUser[];
  onEdit: (application: ApplicationWithUser) => void;
  onDelete: (application: ApplicationWithUser) => void;
  onViewLog?: (application: ApplicationWithUser) => void;
  loading?: boolean;
  schoolsMap?: Map<string, School>;
}

const statusColors: Record<string, string> = {
  '待提交': 'default',
  '已提交': 'processing',
  '待考试': 'warning',
  '已考试': 'purple',
  '面试中': 'cyan',
  '已录取': 'success',
  '已拒绝': 'error',
  '已退出': 'default',
};

const getBandTagColor = (band: string): string => {
  if (band.startsWith('1')) return 'blue';
  if (band.startsWith('2')) return 'orange';
  if (band.startsWith('3')) return 'green';
  return 'default';
};

export default function ApplicationTable({ applications, onEdit, onDelete, onViewLog, loading = false, schoolsMap }: ApplicationTableProps) {
  const handleSchoolNameClick = (application: ApplicationWithUser) => {
    window.open(`/schools?schoolId=${application.schoolId}`, '_blank');
  };

  const columns = [
    {
      title: '学校名称',
      dataIndex: 'schoolName',
      key: 'schoolName',
      width: 200,
      render: (schoolName: string, record: ApplicationWithUser) => {
        const school = schoolsMap?.get(record.schoolId);
        const band = school?.band;
        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSchoolNameClick(record)}
              className="text-teal-600 cursor-pointer bg-transparent border-none p-0 text-left font-medium"
            >
              {schoolName}
            </button>
            {band && (
              <Tag color={getBandTagColor(band)}>{band}</Tag>
            )}
          </div>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={statusColors[status] || 'default'}>{status || '-'}</Tag>
      ),
    },
    {
      title: '地区',
      key: 'district',
      width: 100,
      render: (_: unknown, record: ApplicationWithUser) => {
        const district = schoolsMap?.get(record.schoolId)?.district;
        return district || '-';
      },
    },
    {
      title: '最近里程碑',
      dataIndex: 'latestUpdateDate',
      key: 'latestUpdateDate',
      width: 140,
      render: (date: string | null) => formatDate(date),
    },
    {
      title: '备注',
      dataIndex: 'notes',
      key: 'notes',
      ellipsis: true,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right' as const,
      render: (_: unknown, record: ApplicationWithUser) => (
        <Space>
          {onViewLog && (
            <Button
              type="text"
              icon={<FileTextOutlined />}
              onClick={() => onViewLog(record)}
              title="日誌"
            />
          )}
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => onEdit(record)}
          />
          <Popconfirm
            title="确定删除此申请？"
            onConfirm={() => onDelete(record)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={applications}
      rowKey="id"
      loading={loading}
      pagination={{ pageSize: 100, showSizeChanger: true, pageSizeOptions: ['20', '50', '100', '200'] }}
      size="middle"
      scroll={{ x: 1000 }}
      sticky
    />
  );
}
