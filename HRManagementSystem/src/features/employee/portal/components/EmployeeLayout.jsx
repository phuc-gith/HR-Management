import React, { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../../context/AuthContext";
import {
  Avatar,
  Button,
  ConfigProvider,
  Dropdown,
  Layout,
  Menu,
  Space,
  Typography,
} from "antd";
import {
  AuditOutlined,
  BellOutlined,
  CalendarOutlined,
  DollarOutlined,
  FileTextOutlined,
  HomeOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserOutlined,
} from "@ant-design/icons";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const EmployeeLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const siderWidth = collapsed ? 80 : 236;

  const menuItems = [
    { key: "/employee/portal", icon: <HomeOutlined />, label: "Tổng quan" },
    {
      type: "group",
      label: !collapsed && "CÁ NHÂN",
      children: [
        { key: "/employee/profile", icon: <UserOutlined />, label: "Hồ sơ" },
        { key: "/employee/contracts", icon: <AuditOutlined />, label: "Hợp đồng" },
        { key: "/employee/leave", icon: <FileTextOutlined />, label: "Nghỉ phép" },
      ],
    },
    {
      type: "group",
      label: !collapsed && "CÔNG & HIỆU SUẤT",
      children: [
        { key: "/employee/attendance", icon: <CalendarOutlined />, label: "Công - thưởng - đánh giá" },
      ],
    },
    {
      type: "group",
      label: !collapsed && "ĐÃI NGỘ",
      children: [
        { key: "/employee/payroll", icon: <DollarOutlined />, label: "Lương thưởng" },
        { key: "/employee/benefits", icon: <SafetyCertificateOutlined />, label: "Phúc lợi" },
      ],
    },
    {
      type: "group",
      label: !collapsed && "PHÁT TRIỂN",
      children: [
        { key: "/employee/training", icon: <TeamOutlined />, label: "Đào tạo" },
        { key: "/employee/career", icon: <TrophyOutlined />, label: "Ứng tuyển & thăng tiến" },
      ],
    },
    {
      type: "group",
      label: !collapsed && "TƯƠNG TÁC",
      children: [
        { key: "/employee/communication", icon: <BellOutlined />, label: "Thông báo & hỗ trợ" },
      ],
    },
  ];

  const userMenuItems = {
    items: [
      {
        key: "logout",
        icon: <LogoutOutlined style={{ color: "#ff4d4f" }} />,
        label: <span style={{ color: "#ff4d4f" }}>Đăng xuất</span>,
        onClick: logout,
      },
    ],
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          borderRadius: 8,
          colorPrimary: "#2563eb",
          fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        },
        components: {
          Menu: {
            itemHeight: 38,
            itemMarginBlock: 2,
            itemMarginInline: 0,
            itemPaddingInline: 12,
            groupTitleFontSize: 11,
            groupTitleLineHeight: 1.3,
            darkItemBg: "#0f172a",
            darkSubMenuItemBg: "#0f172a",
            darkItemSelectedBg: "#2563eb",
          },
        },
      }}
    >
      <Layout style={{ minHeight: "100vh", background: "#f8fafc" }}>
        <Sider
          collapsible
          collapsed={collapsed}
          trigger={null}
          width={236}
          style={{
            background: "#0f172a",
            borderRight: "1px solid #1e293b",
            height: "100vh",
            left: 0,
            overflow: "hidden",
            position: "fixed",
            top: 0,
            zIndex: 100,
          }}
        >
          <div
            style={{
              height: 54,
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed ? "center" : "flex-start",
              padding: collapsed ? 0 : "0 16px",
              color: "#fff",
              fontWeight: 800,
              fontSize: 16,
              borderBottom: "1px solid #1e293b",
            }}
          >
            {collapsed ? "EP" : "Employee Portal"}
          </div>

          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
            style={{
              background: "#0f172a",
              borderInlineEnd: 0,
              height: "calc(100vh - 54px)",
              overflowY: "auto",
              padding: "8px 8px 0",
            }}
          />
        </Sider>

        <Layout
          style={{
            marginLeft: siderWidth,
            minHeight: "100vh",
            transition: "margin-left 0.2s ease",
          }}
        >
          <Header
            style={{
              height: 64,
              padding: "0 24px",
              background: "#fff",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed((value) => !value)}
            />

            <Dropdown menu={userMenuItems} placement="bottomRight">
              <Space style={{ cursor: "pointer" }}>
                <Avatar icon={<UserOutlined />} />
                <div style={{ lineHeight: 1.2 }}>
                  <Text strong>{profile?.full_name || "Nhân viên"}</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {profile?.position || profile?.role || "Employee"}
                  </Text>
                </div>
              </Space>
            </Dropdown>
          </Header>

          <Content style={{ padding: 24 }}>
            <Outlet />
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
};

export default EmployeeLayout;
