import { clearAllData, getAllSchools, getApplicationsByUser } from '../../lib/db-new';
import { Button, Space, message, Card, Typography, Alert } from 'antd';
import { DownloadOutlined, DeleteOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';

const { Title, Text } = Typography;

export default function Settings() {
  const { user } = useAuth();
  const [messageApi, contextHolder] = message.useMessage();

  const showMessage = (type: 'success' | 'error', text: string) => {
    messageApi.open({ type, content: text });
  };

  const handleExport = async () => {
    if (!user) return;

    try {
      const [schools, applications] = await Promise.all([
        getAllSchools(),
        getApplicationsByUser(user.id),
      ]);

      const data = {
        user: user.email,
        schools,
        applications,
        exportedAt: new Date().toISOString(),
        version: '2.0.0'
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `school-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', '资料导出成功！');
    } catch {
      showMessage('error', '导出失败，请稍后再试。');
    }
  };

  const handleClearData = async () => {
    const confirmed = confirm(
      '确定要清除所有资料吗？\n\n此操作将删除所有学校资料和申请记录，无法复原。'
    );

    if (confirmed) {
      const doubleConfirm = confirm(
        '⚠️ 最后确认 ⚠️\n\n您真的要删除所有资料吗？此操作不可逆！'
      );

      if (doubleConfirm) {
        try {
          await clearAllData();
          showMessage('success', '所有资料已清除。重新整理页面将重新载入学校资料。');
        } catch {
          showMessage('error', '清除失败，请稍后再试。');
        }
      }
    }
  };

  return (
    <div style={{ maxWidth: 800 }}>
      {contextHolder}
      <Title level={2}>系统设置 System Settings</Title>

      <Card title="资料管理 Data Management" style={{ marginBottom: 16 }}>
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          导出资料以备份，或清除所有资料重新开始。
        </Text>

        <Space>
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExport}
          >
            导出所有资料
          </Button>

          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={handleClearData}
          >
            清除所有资料
          </Button>
        </Space>
      </Card>

      <Card title="资料储存 Storage" style={{ marginBottom: 16 }}>
        <Text type="secondary">
          所有资料储存于浏览器的 IndexedDB 中。资料仅存在于本机，不会上传至云端。清除浏览器资料将会删除所有记录。
        </Text>
      </Card>

      <Card title="关于 About" style={{ marginBottom: 16 }}>
        <Space direction="vertical">
          <Text strong>HK中学转学易</Text>
          <Text>版本 Version: 2.0.0</Text>
          <Text type="secondary">可怜天下父母心</Text>
        </Space>
      </Card>

      <Alert
        type="info"
        showIcon
        message="💡 使用提示 Tips"
        description={
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>建议定期导出资料以备份</li>
            <li>学校资料来源：教育局及各学校官方网站</li>
            <li>申请状态更新后会自动排序至最上方</li>
            <li>每个用户的申请数据相互独立</li>
          </ul>
        }
      />
    </div>
  );
}
