import { useState, useEffect } from 'react';
import { Button, Input, message, Spin, Table, Tag, Space } from 'antd';
import { UserAddOutlined, EditOutlined, DeleteOutlined, KeyOutlined } from '@ant-design/icons';
import {
  getAllUsers,
  createUser,
  updateUser as updateUserDB,
  deleteUser as deleteUserDB,
  getApplicationsByUser,
  initializeDatabase,
  type User
} from '../../lib/db-new';
import { hashPassword, DEFAULT_PASSWORD } from '../../lib/auth-local';

interface UserWithStats extends User {
  applicationCount: number;
}

export default function UserManagement() {
  const [users, setUsers] = useState<UserWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithStats | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      // Ensure database is initialized
      await initializeDatabase();

      const allUsers = await getAllUsers();
      const usersWithStats = await Promise.all(
        (allUsers || []).map(async (user) => {
          const apps = await getApplicationsByUser(user.id);
          return { ...user, applicationCount: apps?.length || 0 };
        })
      );
      setUsers(usersWithStats || []);
    } catch (error) {
      console.error('Error loading users:', error);
      message.error('加载用户列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleDelete = async (userId: string) => {
    if (!confirm('确定要删除此用户吗？此操作不可撤销。')) {
      return;
    }

    try {
      await deleteUserDB(userId);
      message.success('用户已删除');
      loadUsers();
    } catch (error) {
      message.error('删除用户失败');
    }
  };

  const handleResetPassword = async (userId: string) => {
    if (!confirm(`确定要重置此用户的密码吗？密码将重置为默认值 ${DEFAULT_PASSWORD}`)) {
      return;
    }

    try {
      const user = (users || []).find(u => u?.id === userId);
      if (user) {
        const passwordHash = await hashPassword(DEFAULT_PASSWORD);
        await updateUserDB({ ...user, passwordHash });
        message.success(`密码已重置为 ${DEFAULT_PASSWORD}`);
      }
    } catch (error) {
      message.error('重置密码失败');
    }
  };

  const handleToggleActive = async (userId: string, isActive: boolean) => {
    try {
      const user = (users || []).find(u => u?.id === userId);
      if (user) {
        await updateUserDB({ ...user, isActive });
        message.success(isActive ? '用户已启用' : '用户已禁用');
        loadUsers();
      }
    } catch (error) {
      message.error('更新用户状态失败');
    }
  };

  const filteredUsers = (users || []).filter((user) =>
    user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatLastLogin = (date: number | null) => {
    if (!date) return '从未登录';
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (hours < 1) return '刚刚';
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return d.toLocaleDateString('zh-CN');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">用户管理</h1>
        <Button
          type="primary"
          icon={<UserAddOutlined />}
          onClick={() => setAddModalOpen(true)}
        >
          添加用户
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <Input
          placeholder="搜索用户邮箱..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ maxWidth: 300, marginBottom: 16 }}
        />

        {loading ? (
          <div className="flex justify-center py-8">
            <Spin />
          </div>
        ) : (
          <Table
            dataSource={filteredUsers}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            columns={[
              {
                title: '邮箱',
                dataIndex: 'email',
                key: 'email',
              },
              {
                title: '角色',
                dataIndex: 'role',
                key: 'role',
                render: (role: string) => (
                  <Tag color={role === 'admin' ? 'blue' : 'default'}>
                    {role === 'admin' ? '管理员' : '用户'}
                  </Tag>
                ),
              },
              {
                title: '状态',
                dataIndex: 'isActive',
                key: 'isActive',
                render: (isActive: boolean, record: UserWithStats) => (
                  <Tag
                    color={isActive ? 'green' : 'red'}
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleToggleActive(record.id, !isActive)}
                  >
                    {isActive ? '启用' : '禁用'}
                  </Tag>
                ),
              },
              {
                title: '申请数',
                dataIndex: 'applicationCount',
                key: 'applicationCount',
              },
              {
                title: '最后登录',
                dataIndex: 'lastLoginAt',
                key: 'lastLoginAt',
                render: formatLastLogin,
              },
              {
                title: '操作',
                key: 'action',
                render: (_, record) => (
                  <Space>
                    <Button
                      type="text"
                      icon={<EditOutlined />}
                      onClick={() => setEditingUser(record)}
                    />
                    <Button
                      type="text"
                      icon={<KeyOutlined />}
                      onClick={() => handleResetPassword(record.id)}
                      title="重置密码"
                    />
                    {record.role !== 'admin' && (
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => handleDelete(record.id)}
                      />
                    )}
                  </Space>
                ),
              },
            ]}
          />
        )}
      </div>

      {/* Add User Modal */}
      {addModalOpen && (
        <AddUserModal
          onClose={() => setAddModalOpen(false)}
          onSuccess={() => {
            setAddModalOpen(false);
            loadUsers();
          }}
        />
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSuccess={() => {
            setEditingUser(null);
            loadUsers();
          }}
        />
      )}
    </div>
  );
}

// Add User Modal Component
function AddUserModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !email.includes('@')) {
      message.error('请输入有效的邮箱地址');
      return;
    }

    setLoading(true);
    try {
      const passwordHash = await hashPassword(DEFAULT_PASSWORD);
      const newUser: User = {
        id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        email: email.toLowerCase(),
        passwordHash,
        role,
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        lastLoginAt: null,
      };
      await createUser(newUser);
      message.success(`用户创建成功！默认密码: ${DEFAULT_PASSWORD}`);
      onSuccess();
    } catch (error: any) {
      if (error.message?.includes('already exists') || error.name === 'ConstraintError') {
        message.error('该邮箱已存在');
      } else {
        message.error('创建用户失败');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-bold mb-4">添加新用户</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded px-3 py-2"
              placeholder="user@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">默认密码</label>
            <input
              type="text"
              value={DEFAULT_PASSWORD}
              disabled
              className="w-full border rounded px-3 py-2 bg-gray-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">角色</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="role"
                  checked={role === 'user'}
                  onChange={() => setRole('user')}
                  className="mr-2"
                />
                用户
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="role"
                  checked={role === 'admin'}
                  onChange={() => setRole('admin')}
                  className="mr-2"
                />
                管理员
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={handleSubmit} loading={loading}>
            添加
          </Button>
        </div>
      </div>
    </div>
  );
}

// Edit User Modal Component
function EditUserModal({ user, onClose, onSuccess }: { user: UserWithStats; onClose: () => void; onSuccess: () => void }) {
  const [email, setEmail] = useState(user.email);
  const [isActive, setIsActive] = useState(user.isActive);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !email.includes('@')) {
      message.error('请输入有效的邮箱地址');
      return;
    }

    setLoading(true);
    try {
      await updateUserDB({
        ...user,
        email: email.toLowerCase(),
        isActive,
      });
      message.success('用户信息已更新');
      onSuccess();
    } catch (error) {
      message.error('更新用户失败');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!confirm(`确定要重置此用户的密码吗？密码将重置为 ${DEFAULT_PASSWORD}`)) {
      return;
    }

    try {
      const passwordHash = await hashPassword(DEFAULT_PASSWORD);
      await updateUserDB({ ...user, passwordHash });
      message.success(`密码已重置为 ${DEFAULT_PASSWORD}`);
    } catch (error) {
      message.error('重置密码失败');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-bold mb-4">编辑用户</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">状态</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="status"
                  checked={isActive}
                  onChange={() => setIsActive(true)}
                  className="mr-2"
                />
                启用
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="status"
                  checked={!isActive}
                  onChange={() => setIsActive(false)}
                  className="mr-2"
                />
                禁用
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-between mt-6">
          <Button onClick={handleResetPassword}>重置密码</Button>
          <div className="flex gap-2">
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" onClick={handleSubmit} loading={loading}>
              保存
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
