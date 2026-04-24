import { clearAllData, getAllSchools, getAllApplications, importApplicationsFromExcel } from '../lib/db';
import { Button, Space, message, Card, Typography, Alert } from 'antd';
import { DownloadOutlined, DeleteOutlined, SyncOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

export default function Settings() {
  const [messageApi, contextHolder] = message.useMessage();

  const showMessage = (type: 'success' | 'error', text: string) => {
    messageApi.open({ type, content: text });
  };

  const handleExport = async () => {
    try {
      const [schools, applications] = await Promise.all([
        getAllSchools(),
        getAllApplications(),
      ]);

      const data = {
        schools,
        applications,
        exportedAt: new Date().toISOString(),
        version: '1.0.0'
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

  const handleReimportFromExcel = async () => {
    const confirmed = confirm(
      '确定要从 Excel 重新导入申请资料吗？\n\n此操作将覆盖当前的申请记录。'
    );

    if (confirmed) {
      try {
        await importApplicationsFromExcel();
        showMessage('success', '申请资料已从 Excel 重新导入！请刷新页面查看更新。');
      } catch {
        showMessage('error', '导入失败，请稍后再试。');
      }
    }
  };

  return (
    <div style={{ maxWidth: 800 }}>
      {contextHolder}
      <Title level={2}>设置 Settings</Title>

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
            icon={<SyncOutlined />}
            onClick={handleReimportFromExcel}
          >
            从 Excel 重新导入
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
          <Text>版本 Version: 1.0.0</Text>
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
          </ul>
        }
      />
    </div>
  );
}
