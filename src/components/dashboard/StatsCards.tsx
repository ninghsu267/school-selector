import type { DashboardStats } from '../../types';
import { GraduationCap, Clock, Calendar, CheckCircle } from 'lucide-react';

interface StatsCardsProps {
  stats: DashboardStats;
  loading: boolean;
}

export default function StatsCards({ stats, loading }: StatsCardsProps) {
  const cards = [
    {
      title: '追蹤學校',
      titleEn: 'Total Tracked',
      value: stats.totalTracked,
      icon: GraduationCap,
      color: 'bg-blue-500',
    },
    {
      title: '待提交',
      titleEn: 'Pending Submission',
      value: stats.pendingSubmission,
      icon: Clock,
      color: 'bg-yellow-500',
    },
    {
      title: '近期活動',
      titleEn: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: Calendar,
      color: 'bg-orange-500',
    },
    {
      title: '已完成',
      titleEn: 'Completed',
      value: stats.completed,
      icon: CheckCircle,
      color: 'bg-green-500',
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-4"
        >
          <div className="flex items-center gap-3">
            <div className={`${card.color} p-2 rounded-lg`}>
              <card.icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500">{card.title}</p>
              <p className="text-2xl font-bold">{card.value}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
