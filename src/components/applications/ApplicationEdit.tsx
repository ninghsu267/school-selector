import { useState } from 'react';
import type { ApplicationWithUser } from '../../../lib/db-new';
import { APPLICATION_STATUSES } from '../../lib/utils';
import { Modal, Form, Select, DatePicker, Input, Button, Space } from 'antd';
import dayjs from 'dayjs';

interface ApplicationEditProps {
  application: ApplicationWithUser;
  onSave: (application: ApplicationWithUser) => void;
  onClose: () => void;
}

const { TextArea } = Input;

export default function ApplicationEdit({ application, onSave, onClose }: ApplicationEditProps) {
  const [app, setApp] = useState<ApplicationWithUser>({ ...application });

  const handleSave = () => {
    onSave({ ...app, updatedAt: Date.now() });
    onClose();
  };

  return (
    <Modal
      title="编辑申请"
      open={true}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose}>
          取消
        </Button>,
        <Button key="save" type="primary" onClick={handleSave}>
          保存变更
        </Button>,
      ]}
      width={500}
    >
      <div style={{ marginBottom: 16, fontSize: 16, fontWeight: 500, color: '#333', borderBottom: '1px solid #f0f0f0', paddingBottom: 12 }}>
        {app.schoolName}
      </div>

      <Form layout="vertical">
        <Form.Item label="状态">
          <Select
            value={app.status}
            onChange={(value) => setApp({ ...app, status: value })}
            options={APPLICATION_STATUSES.map(s => ({ value: s, label: s }))}
          />
        </Form.Item>

        <Space size="large" style={{ width: '100%' }}>
          <Form.Item label="提交日期" style={{ flex: 1 }}>
            <DatePicker
              style={{ width: '100%' }}
              value={app.submitDate ? dayjs(app.submitDate) : null}
              onChange={(date) => setApp({ ...app, submitDate: date ? date.format('YYYY-MM-DD') : null })}
              placeholder="选择日期"
            />
          </Form.Item>

          <Form.Item label="考试日期" style={{ flex: 1 }}>
            <DatePicker
              style={{ width: '100%' }}
              value={app.examDate ? dayjs(app.examDate) : null}
              onChange={(date) => setApp({ ...app, examDate: date ? date.format('YYYY-MM-DD') : null })}
              placeholder="选择日期"
            />
          </Form.Item>

          <Form.Item label="面试日期" style={{ flex: 1 }}>
            <DatePicker
              style={{ width: '100%' }}
              value={app.interviewDate ? dayjs(app.interviewDate) : null}
              onChange={(date) => setApp({ ...app, interviewDate: date ? date.format('YYYY-MM-DD') : null })}
              placeholder="选择日期"
            />
          </Form.Item>
        </Space>

        <Form.Item label="申请方式">
          <Input
            value={app.applicationMethod}
            onChange={(e) => setApp({ ...app, applicationMethod: e.target.value })}
            placeholder="例如：可线上、需到校"
          />
        </Form.Item>

        <Form.Item label="开放年级">
          <Input
            value={app.openGrades}
            onChange={(e) => setApp({ ...app, openGrades: e.target.value })}
            placeholder="例如：F1, F2, F3"
          />
        </Form.Item>

        <Form.Item label="备注">
          <TextArea
            value={app.notes}
            onChange={(e) => setApp({ ...app, notes: e.target.value })}
            rows={3}
            placeholder="添加备注..."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
