import React, { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Space, Button, ConfigProvider, App } from 'antd';
import { 
  UserOutlined, DashboardOutlined, CalendarOutlined, 
  DollarOutlined, LogoutOutlined, SafetyCertificateOutlined,
  NotificationOutlined, SolutionOutlined, BarChartOutlined, 
  SettingOutlined, MenuFoldOutlined, MenuUnfoldOutlined
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const { Header, Sider, Content } = Layout;

// KHỞI TẠO BIẾN THÔNG BÁO TOÀN CỤC EXPORT ĐI CÁC TRANG CON
export let globalMessage = null;

const MessageConfigurator = () => {
  const { message } = App.useApp();
  globalMessage = message;
  return null;
};

const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const adminMenuItems = [
    { key: '/', icon: <DashboardOutlined style={{ fontSize: '17px' }} />, label: 'Bảng điều khiển' },
    { type: 'divider', style: { borderColor: '#1e293b', margin: '12px 0' } },
    {
      type: 'group',
      label: !collapsed && <span style={{ color: '#64748b', fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px' }}>QUẢN TRỊ NHÂN SỰ</span>,
      children: [
        {
          key: 'sub-hr',
          icon: <UserOutlined style={{ fontSize: '17px' }} />,
          label: 'Hồ sơ & Lộ trình',
          children: [
            { key: '/admin/employees', label: 'Hồ sơ nhân viên (AD-HRM01)' },
            { key: '/admin/contracts', label: 'Hợp đồng lao động (AD-HRM08)' },
            { key: '/admin/promotions', label: 'Lộ trình thăng tiến (AD-HRM15)' },
          ],
        },
        {
          key: 'sub-recruitment',
          icon: <SolutionOutlined style={{ fontSize: '17px' }} />,
          label: 'Tuyển dụng & Thử việc',
          children: [
            { key: '/admin/recruitment', label: 'Quy trình tuyển dụng (AD-HRM14)' },
          ],
        }
      ]
    },
    { type: 'divider', style: { borderColor: '#1e293b', margin: '12px 0' } },
    {
      type: 'group',
      label: !collapsed && <span style={{ color: '#64748b', fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px' }}>VẬN HÀNH & ĐÃI NGỘ</span>,
      children: [
        {
          key: 'sub-ops',
          icon: <CalendarOutlined style={{ fontSize: '17px' }} />,
          label: 'Công & Nghỉ phép',
          children: [
            { key: '/admin/attendance', label: 'Quản lý chấm công (AD-HRM02)' },
            { key: '/admin/leave-requests', label: 'Duyệt đơn nghỉ phép (AD-HRM05)' },
          ],
        },
        {
          key: 'sub-finance',
          icon: <DollarOutlined style={{ fontSize: '17px' }} />,
          label: 'Tài chính & Đào tạo',
          children: [
            { key: '/admin/payroll', label: 'Quản lý lương thưởng (AD-HRM03)' },
            { key: '/admin/benefits', label: 'Chính sách phúc lợi (AD-HRM07)' },
            { key: '/admin/training', label: 'Quản lý đào tạo (AD-HRM06)' },
          ],
        }
      ]
    },
    { type: 'divider', style: { borderColor: '#1e293b', margin: '12px 0' } },
    {
      type: 'group',
      label: !collapsed && <span style={{ color: '#64748b', fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px' }}>TƯƠNG TÁC & HỆ THỐNG</span>,
      children: [
        {
          key: 'sub-comm',
          icon: <NotificationOutlined style={{ fontSize: '17px' }} />,
          label: 'Truyền thông nội bộ',
          children: [
            { key: '/admin/announcements', label: 'Gửi thông báo (AD-HRM09)' },
            { key: '/admin/support', label: 'Hỗ trợ kỹ thuật (AD-HRM10)' },
          ],
        },
        {
          key: 'sub-sys',
          icon: <SettingOutlined style={{ fontSize: '17px' }} />,
          label: 'Hệ thống & Bảo mật',
          children: [
            { key: '/admin/security', label: 'Bảo mật hệ thống (AD-HRM11)' },
            { key: '/admin/config', label: 'Cấu hình tham số (AD-HRM13)' },
          ],
        },
        { key: '/admin/reports', icon: <BarChartOutlined style={{ fontSize: '17px' }} />, label: 'Báo cáo chiến lược (AD-HRM12)' }
      ]
    }
  ];

  const userMenuItems = {
    items: [
      { key: 'logout', icon: <LogoutOutlined style={{ color: '#ff4d4f' }} />, label: <span style={{ color: '#ff4d4f', fontWeight: 500 }}>Đăng xuất hệ thống</span>, onClick: logout },
    ],
  };

  return (
    <ConfigProvider
      theme={{
        token: { borderRadius: 8, fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" },
        components: {
          Layout: { bodyBg: '#f8fafc', headerBg: '#ffffff', siderBg: '#0f172a' },
          Menu: { darkItemBg: '#0f172a', darkSubMenuItemBg: '#0b0f19', darkItemColor: '#94a3b8', darkItemHoverColor: '#ffffff', darkItemSelectedColor: '#ffffff', darkItemSelectedBg: '#3b82f6', itemHeight: 44, subMenuItemBorderRadius: 8 }
        }
      }}
    >
      <App>
        <MessageConfigurator />
        <Layout style={{ minHeight: '100vh' }}>
          <Sider trigger={null} collapsible collapsed={collapsed} width={280} style={{ position: 'sticky', top: 0, height: '100vh', zIndex: 10, borderRight: '1px solid #1e293b' }}>
            <div style={{ height: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 24px' }}>
              <div style={{ width: '100%', padding: '8px 0', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', borderRadius: '8px', color: '#fff', fontWeight: 800, fontSize: collapsed ? '13px' : '15px', letterSpacing: '1.5px', textAlign: 'center', boxShadow: '0 4px 12px rgba(37,99,235,0.25)' }}>
                {collapsed ? 'HRM' : 'HRM PLATFORM'}
              </div>
            </div>
            <div style={{ height: 'calc(100vh - 70px)', overflowY: 'auto', padding: '0 12px 24px 12px' }} className="custom-scrollbar">
              <Menu theme="dark" mode="inline" defaultOpenKeys={['sub-hr']} selectedKeys={[location.pathname]} items={adminMenuItems} onClick={(e) => navigate(e.key)} style={{ borderRight: 0, background: 'transparent' }} />
            </div>
          </Sider>
          
          <Layout>
            <Header style={{ padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9' }}>
              <Button type="text" icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} onClick={() => setCollapsed(!collapsed)} style={{ fontSize: '16px', width: 40, height: 40, borderRadius: '8px', color: '#64748b' }} />
              <Dropdown menu={userMenuItems} placement="bottomRight" trigger={['click']} dropdownStyle={{ borderRadius: '8px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)' }}>
                <a onClick={(e) => e.preventDefault()} style={{ textDecoration: 'none' }}>
                  <div style={{ cursor: 'pointer', padding: '6px 14px', borderRadius: '8px', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', gap: '12px', border: '1px solid #e2e8f0' }} className="user-dropdown-hover">
                    <Avatar style={{ backgroundColor: '#dbeafe', color: '#2563eb', fontWeight: 700 }} size="large">
                      {profile?.full_name?.charAt(0).toUpperCase() || 'A'}
                    </Avatar>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: '1.4' }}>
                      <span style={{ color: '#0f172a', fontSize: '14px', fontWeight: 600 }}>{profile?.full_name || 'Lê Hồng Phúc'}</span>
                      <span style={{ color: '#10b981', fontSize: '11px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <span style={{ width: '6px', height: '6px', backgroundColor: '#10b981', borderRadius: '50%', display: 'inline-block' }} /> Ban Quản Trị
                      </span>
                    </div>
                  </div>
                </a>
              </Dropdown>
            </Header>
            <Content style={{ padding: '32px', overflowY: 'auto', maxHeight: 'calc(100vh - 65px)' }}>
              <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
                <Outlet />
              </div>
            </Content>
          </Layout>
        </Layout>
      </App>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
        .ant-menu-dark.ant-menu-inline .ant-menu-item-selected { box-shadow: 0 4px 12px rgba(37,99,235,0.2) !important; }
        .ant-menu-item, .ant-menu-submenu-title { margin: 4px 0 !important; border-radius: 8px !important; width: 100% !important; }
        .user-dropdown-hover:hover { background-color: #f1f5f9 !important; border-color: #cbd5e1 !important; }
      `}</style>
    </ConfigProvider>
  );
};

export default AdminLayout;