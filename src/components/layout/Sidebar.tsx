import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, Button, Avatar, Dropdown } from 'antd';
import { DashboardOutlined, BookOutlined, SettingOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';

const navItems = [
  { key: '/dashboard', label: '总览', icon: <DashboardOutlined /> },
  { key: '/schools', label: '学校库', icon: <BookOutlined /> },
  { key: '/settings', label: '设置', icon: <SettingOutlined /> },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 p-4 z-10 flex flex-col">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-gray-900">HK中学转学易</h1>
        <p className="text-sm text-gray-500">可怜天下父母心</p>
      </div>

      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={navItems}
        onClick={({ key }) => navigate(key)}
        style={{ border: 'none', background: 'transparent' }}
        className="flex-1"
      />

      {/* User section at bottom */}
      <div className="mt-auto pt-4 border-t border-gray-100">
        <Dropdown
          menu={{ items: userMenuItems }}
          placement="topLeft"
          trigger={['click']}
        >
          <div className="flex items-center gap-3 p-2 rounded-lg bg-gray-50 cursor-pointer">
            <Avatar
              size={36}
              icon={<UserOutlined />}
              className="bg-teal-500"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.username}
              </p>
              <p className="text-xs text-gray-500">点击退出登录</p>
            </div>
          </div>
        </Dropdown>
      </div>
    </aside>
  );
}
