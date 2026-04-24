import { Card, Typography, Divider } from 'antd';
import { BellOutlined } from '@ant-design/icons';

const { Text } = Typography;

// News data - in a real app this would come from an API or database
const newsItems = [
  {
    id: '1',
    title: '2025-2026 插班申请已经开始',
    date: '2025-04-15',
    category: '通知',
  },
  {
    id: '2',
    title: '部分学校已开放秋季插班',
    date: '2025-04-10',
    category: '学校动态',
  },
  {
    id: '3',
    title: '转校申请注意事项',
    date: '2025-04-01',
    category: '攻略',
  },
];

export default function NewsSection() {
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
      {newsItems.map((item, index) => (
        <div key={item.id}>
          <Text strong>{item.title}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>{item.date}</Text>
          <Text style={{ fontSize: 12, marginLeft: 8, color: '#14b8a6' }}>{item.category}</Text>
          {index < newsItems.length - 1 && <Divider style={{ margin: '8px 0' }} />}
        </div>
      ))}
    </Card>
  );
}
