import { Button, Space } from 'antd';
import { PlusOutlined, ExportOutlined } from '@ant-design/icons';

interface QuickActionsProps {
  onAddSchool: () => void;
  onExport: () => void;
}

export default function QuickActions({ onAddSchool, onExport }: QuickActionsProps) {
  return (
    <Space>
      <Button type="primary" icon={<PlusOutlined />} onClick={onAddSchool}>
        新增学校
      </Button>
      <Button icon={<ExportOutlined />} onClick={onExport}>
        导出资料
      </Button>
    </Space>
  );
}
