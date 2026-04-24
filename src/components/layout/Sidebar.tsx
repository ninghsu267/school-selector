import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, Avatar, Dropdown } from 'antd';
import { DashboardOutlined, BookOutlined, SettingOutlined, LogoutOutlined, UserOutlined, TeamOutlined, ToolOutlined } from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAdmin } = useAuth();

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

  // Determine which menu item is selected
  const getSelectedKey = () => {
    if (location.pathname.startsWith('/schools')) return '/schools';
    if (location.pathname.startsWith('/settings/users')) return '/settings/users';
    if (location.pathname.startsWith('/settings/system')) return '/settings/system';
    if (location.pathname.startsWith('/settings')) return '/settings/system';
    return '/dashboard';
  };

  // Get open keys for settings submenu
  const getOpenKeys = () => {
    if (location.pathname.startsWith('/settings')) {
      return ['settings'];
    }
    return [];
  };

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '总览',
      onClick: () => navigate('/dashboard'),
    },
    {
      key: '/schools',
      icon: <BookOutlined />,
      label: '学校库',
      onClick: () => navigate('/schools'),
    },
    ...(isAdmin ? [{
      key: 'settings',
      icon: <SettingOutlined />,
      label: '设置',
      children: [
        {
          key: '/settings/system',
          icon: <ToolOutlined />,
          label: '系统设置',
          onClick: () => navigate('/settings/system'),
        },
        {
          key: '/settings/users',
          icon: <TeamOutlined />,
          label: '用户管理',
          onClick: () => navigate('/settings/users'),
        },
      ],
    }] : []),
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 p-4 z-10 flex flex-col">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-gray-900">HK中学转学易</h1>
        <p className="text-sm text-gray-500">可怜天下父母心</p>
      </div>

      <Menu
        mode="inline"
        selectedKeys={[getSelectedKey()]}
        defaultOpenKeys={getOpenKeys()}
        items={menuItems}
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
                {user?.email}
              </p>
              <p className="text-xs text-gray-500">
                {user?.role === 'admin' ? '管理员' : '用户'}
              </p>
            </div>
          </div>
        </Dropdown>
      </div>
    </aside>
  );
}
