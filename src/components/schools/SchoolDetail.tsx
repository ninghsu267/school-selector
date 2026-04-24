import type { School } from '../../types';
import { Descriptions, Tag, Space, Button } from 'antd';
import { PhoneOutlined, MailOutlined, GlobalOutlined, EnvironmentOutlined, CheckCircleOutlined, CloseCircleOutlined, ArrowLeftOutlined } from '@ant-design/icons';

interface SchoolDetailProps {
  school: School;
  onClose: () => void;
  onAddToTracking: () => void;
  isAlreadyTracked: boolean;
}

export default function SchoolDetail({ school, onClose, onAddToTracking, isAlreadyTracked }: SchoolDetailProps) {
  const getBandColor = (band: string) => {
    if (band?.startsWith('1')) return 'blue';
    if (band?.startsWith('2')) return 'orange';
    return 'green';
  };

  const getOpenStatusTag = (status: string) => {
    if (status === '已開放' || status === '已开放') {
      return <Tag icon={<CheckCircleOutlined />} color="success">{status}</Tag>;
    } else if (status === '暂未開放' || status === '暂未开放') {
      return <Tag icon={<CloseCircleOutlined />} color="error">{status}</Tag>;
    }
    return status ? <Tag>{status}</Tag> : '-';
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', paddingBottom: '100px' }}>
      {/* Sticky Action Button at Bottom */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: '256px', // Sidebar width
        right: 0,
        padding: '16px 24px',
        background: 'white',
        borderTop: '1px solid #f0f0f0',
        zIndex: 1000,
        boxShadow: '0 -2px 8px rgba(0,0,0,0.06)'
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <Button
            type={isAlreadyTracked ? 'default' : 'primary'}
            size="large"
            disabled={isAlreadyTracked}
            onClick={onAddToTracking}
          >
            {isAlreadyTracked ? '已加入申请' : '加入申请清单'}
          </Button>
        </div>
      </div>

      <div style={{ padding: '24px', maxWidth: 900, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={onClose}
            style={{ marginBottom: 16 }}
          >
            返回
          </Button>
          <h1 style={{ fontSize: 28, marginBottom: 8 }}>{school.name}</h1>
          <Space>
            {school.band && <Tag color={getBandColor(school.band)}>{school.band}</Tag>}
            {school.type && <Tag>{school.type}</Tag>}
            {school.instructionMode && <Tag>{school.instructionMode}</Tag>}
            {school.gender && <Tag>{school.gender}</Tag>}
            {getOpenStatusTag(school.openStatus || '')}
          </Space>
        </div>

      {/* Basic Info */}
      <Descriptions bordered column={2} size="small" style={{ marginBottom: 24 }}>
        <Descriptions.Item label="地区">{school.district || '-'}</Descriptions.Item>
        <Descriptions.Item label="学费">{school.tuition || '免费'}</Descriptions.Item>
        <Descriptions.Item label="教学语言">{school.language || '-'}</Descriptions.Item>
        <Descriptions.Item label="授课模式">{school.instructionMode || '-'}</Descriptions.Item>
        <Descriptions.Item label="开放情况" span={2}>
          {getOpenStatusTag(school.openStatus || '')}
        </Descriptions.Item>
        <Descriptions.Item label="插班时间" span={2}>
          {school.transferTime || '-'}
        </Descriptions.Item>
        <Descriptions.Item label="网络">{school.network || '-'}</Descriptions.Item>
        <Descriptions.Item label="类型">{school.type || '-'}</Descriptions.Item>
      </Descriptions>

      {/* Contact Info */}
      <h2 style={{ fontSize: 18, marginBottom: 16 }}>联系信息</h2>
      <Descriptions bordered column={1} size="small" style={{ marginBottom: 24 }}>
        {school.address && (
          <Descriptions.Item label="地址">
            <EnvironmentOutlined style={{ marginRight: 8 }} />
            {school.address}
          </Descriptions.Item>
        )}
        {school.phone && (
          <Descriptions.Item label="电话">
            <PhoneOutlined style={{ marginRight: 8 }} />
            {school.phone}
          </Descriptions.Item>
        )}
        {school.email && (
          <Descriptions.Item label="电邮">
            <MailOutlined style={{ marginRight: 8 }} />
            <a href={`mailto:${school.email}`}>{school.email}</a>
          </Descriptions.Item>
        )}
        {school.website && (
          <Descriptions.Item label="网站">
            <GlobalOutlined style={{ marginRight: 8 }} />
            <a href={school.website} target="_blank" rel="noopener noreferrer">
              {school.website}
            </a>
          </Descriptions.Item>
        )}
      </Descriptions>

      {/* School Description */}
      {school.description && (
        <>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>学校简介</h2>
          <div style={{
            background: '#f5f5f5',
            padding: 16,
            borderRadius: 8,
            marginBottom: 24,
            lineHeight: 1.8,
            whiteSpace: 'pre-wrap'
          }}>
            {school.description}
          </div>
        </>
      )}

      {/* Language Policy */}
      {school.languagePolicy && (
        <>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>语言政策</h2>
          <div style={{
            background: '#f5f5f5',
            padding: 16,
            borderRadius: 8,
            marginBottom: 24,
            lineHeight: 1.8,
            whiteSpace: 'pre-wrap'
          }}>
            {school.languagePolicy}
          </div>
        </>
      )}

      {/* Philosophy */}
      {school.philosophy && (
        <>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>办学理念</h2>
          <div style={{
            background: '#f5f5f5',
            padding: 16,
            borderRadius: 8,
            marginBottom: 24,
            lineHeight: 1.8,
            whiteSpace: 'pre-wrap'
          }}>
            {school.philosophy}
          </div>
        </>
      )}
    </div>
  </div>
  );
}
