import type { School } from '../../types';
import { Table, Button, Tag } from 'antd';
import { PlusOutlined, CheckOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

interface SchoolTableProps {
  schools: School[];
  onSelect: (school: School) => void;
  onPick: (school: School) => void;
  loading: boolean;
  trackedSchoolIds: string[];
}

export default function SchoolTable({ schools, onSelect, onPick, loading, trackedSchoolIds = [] }: SchoolTableProps) {
  const columns: ColumnsType<School> = [
    {
      title: '学校名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
      fixed: 'left',
      render: (name: string, record: School) => (
        <a onClick={() => onSelect(record)}>{name}</a>
      ),
    },
    {
      title: 'Band',
      dataIndex: 'band',
      key: 'band',
      width: 70,
      render: (band: string) => (band && typeof band === 'string') ? (
        <Tag color={band.startsWith('1') ? 'blue' : band.startsWith('2') ? 'orange' : 'green'}>
          {band}
        </Tag>
      ) : null,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 80,
    },
    {
      title: '教学语言',
      dataIndex: 'instructionMode',
      key: 'instructionMode',
      width: 100,
    },
    {
      title: '地区',
      dataIndex: 'district',
      key: 'district',
      width: 90,
    },
    {
      title: '性别',
      dataIndex: 'gender',
      key: 'gender',
      width: 70,
    },
    {
      title: '开放情况',
      dataIndex: 'openStatus',
      key: 'openStatus',
      width: 100,
      render: (status: string) => status ? (
        <Tag color={status === '已開放' ? 'green' : 'red'}>
          {status}
        </Tag>
      ) : null,
    },
    {
      title: '插班时间',
      dataIndex: 'transferTime',
      key: 'transferTime',
      width: 150,
      ellipsis: true,
    },
    {
      title: '操作',
      key: 'action',
      width: 130,
      fixed: 'right',
      render: (_, record: School) => {
        const isTracked = trackedSchoolIds.includes(record.id);
        return (
          <div style={{ whiteSpace: 'nowrap' }}>
            {isTracked ? (
              <span style={{ color: '#52c41a', fontSize: 12 }}>
                <CheckOutlined /> 已申请
              </span>
            ) : (
              <Button
                type="primary"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onPick(record);
                }}
              >
                <PlusOutlined /> 加入申请
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={schools}
      rowKey="id"
      loading={loading}
      pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (total) => `共 ${total} 间学校` }}
      size="middle"
      scroll={{ x: 1200 }}
    />
  );
}
