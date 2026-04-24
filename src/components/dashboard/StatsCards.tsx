import type { DashboardStats } from '../../types';
import { Card, Row, Col, Statistic } from 'antd';
import { UserOutlined, ClockCircleOutlined, CalendarOutlined, CheckCircleOutlined } from '@ant-design/icons';

interface StatsCardsProps {
  stats: DashboardStats;
  loading: boolean;
}

export default function StatsCards({ stats, loading }: StatsCardsProps) {
  const cards = [
    {
      title: '追踪学校',
      titleEn: 'Total Tracked',
      value: stats.totalTracked,
      icon: <UserOutlined style={{ fontSize: 24, color: '#14b8a6' }} />,
    },
    {
      title: '待提交',
      titleEn: 'Pending Submission',
      value: stats.pendingSubmission,
      icon: <ClockCircleOutlined style={{ fontSize: 24, color: '#faad14' }} />,
    },
    {
      title: '近期活动',
      titleEn: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: <CalendarOutlined style={{ fontSize: 24, color: '#fa8c16' }} />,
    },
    {
      title: '已完成',
      titleEn: 'Completed',
      value: stats.completed,
      icon: <CheckCircleOutlined style={{ fontSize: 24, color: '#52c41a' }} />,
    },
  ];

  if (loading) {
    return (
      <Row gutter={[16, 16]}>
        {[1, 2, 3, 4].map((i) => (
          <Col key={i} span={6}>
            <Card loading={true} />
          </Col>
        ))}
      </Row>
    );
  }

  return (
    <Row gutter={[16, 16]}>
      {cards.map((card) => (
        <Col key={card.title} span={6}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {card.icon}
              <Statistic title={card.title} value={card.value} />
            </div>
          </Card>
        </Col>
      ))}
    </Row>
  );
}
