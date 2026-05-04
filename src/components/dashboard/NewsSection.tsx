import { useState, useEffect } from 'react';
import { Card, Typography, Divider } from 'antd';
import { BellOutlined, PlusCircleOutlined, EditOutlined } from '@ant-design/icons';
import activitiesData from '../../data/activities.json';

const { Text } = Typography;

interface ActivityItem {
  id: string;
  applicationId: string;
  schoolName: string;
  activityType: 'picked' | 'status_updated';
  oldStatus?: string;
  newStatus?: string;
  timestamp: number;
}

export default function NewsSection() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  useEffect(() => {
    const loadActivities = () => {
      const loaded = activitiesData as ActivityItem[];
      setActivities(loaded.sort((a, b) => b.timestamp - a.timestamp).slice(0, 20));
    };
    loadActivities();

    const handleRefresh = () => loadActivities();
    window.addEventListener('refresh-news', handleRefresh);
    return () => window.removeEventListener('refresh-news', handleRefresh);
  }, []);

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const getActivityText = (activity: ActivityItem) => {
    if (activity.activityType === 'picked') {
      return { icon: <PlusCircleOutlined style={{ color: '#14b8a6' }} />, text: `新增申请：${activity.schoolName}`, category: '新增' };
    }
    return { icon: <EditOutlined style={{ color: '#f59e0b' }} />, text: `更新状态：${activity.schoolName} ${activity.oldStatus || ''} → ${activity.newStatus || '待提交'}`, category: '更新' };
  };

  return (
    <Card
      title={
        <span>
          <BellOutlined style={{ marginRight: 8 }} />
          最新消息
        </span>
      }
      size="small"
    >
      {activities.length === 0 && (
        <Text type="secondary" style={{ fontSize: 12 }}>暂无更新</Text>
      )}
      {activities.map((item, index) => {
        const { icon, text, category } = getActivityText(item);
        return (
          <div key={item.id}>
            <Text strong style={{ fontSize: 13 }}>{icon} {text}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 11 }}>{formatDate(item.timestamp)}</Text>
            <Text style={{ fontSize: 11, marginLeft: 8, color: '#14b8a6' }}>{category}</Text>
            {index < activities.length - 1 && <Divider style={{ margin: '8px 0' }} />}
          </div>
        );
      })}
    </Card>
  );
}
