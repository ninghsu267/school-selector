import { useNavigate } from 'react-router-dom';
import { Table, Button, Tag, Space, Popconfirm } from 'antd';
import { EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { School } from '../../types';
import type { ApplicationWithUser } from '../../../lib/db-new';

interface ApplicationTableProps {
  applications: ApplicationWithUser[];
  onEdit: (application: ApplicationWithUser) => void;
  onDelete: (application: ApplicationWithUser) => void;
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

export default function ApplicationTable({ applications, onEdit, onDelete, loading = false }: ApplicationTableProps) {
  const navigate = useNavigate();

  const handleSchoolNameClick = (application: ApplicationWithUser) => {
    // Navigate to schools page with school ID as a query parameter
    navigate(`/schools?schoolId=${application.schoolId}`);
  };

  const columns = [
    {
      title: '学校名称',
      dataIndex: 'schoolName',
      key: 'schoolName',
      width: 200,
      render: (schoolName: string, record: ApplicationWithUser) => (
        <button
          onClick={() => handleSchoolNameClick(record)}
          className="text-teal-600 cursor-pointer bg-transparent border-none p-0 text-left font-medium"
        >
          {schoolName}
        </button>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={statusColors[status] || 'default'}>{status}</Tag>
      ),
    },
    {
      title: '提交日期',
      dataIndex: 'submitDate',
      key: 'submitDate',
      width: 120,
      render: (date: string | null) => date || '-',
    },
    {
      title: '考试日期',
      dataIndex: 'examDate',
      key: 'examDate',
      width: 120,
      render: (date: string | null) => date || '-',
    },
    {
      title: '面试日期',
      dataIndex: 'interviewDate',
      key: 'interviewDate',
      width: 120,
      render: (date: string | null) => date || '-',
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
    />
  );
}
