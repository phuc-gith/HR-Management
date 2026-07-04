import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../../context/AuthContext";
import {
  Avatar,
  Button,
  Card,
  Col,
  Descriptions,
  Progress,
  Row,
  Space,
  Statistic,
  Tag,
  Timeline,
  Typography,
} from "antd";
import {
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  FileTextOutlined,
  IdcardOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserOutlined,
} from "@ant-design/icons";

const { Title, Text } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const moduleCards = [
  {
    code: "EMP-ATT01",
    label: "Chấm công",
    value: "22/24",
    suffix: "ngày",
    icon: <CalendarOutlined />,
    color: "#2563eb",
  },
  {
    code: "EMP-SAL01",
    label: "Lương tháng",
    value: "Đã kết toán",
    suffix: "",
    icon: <DollarOutlined />,
    color: "#16a34a",
  },
  {
    code: "EMP-BEN01",
    label: "Phúc lợi",
    value: "3",
    suffix: "chính sách",
    icon: <SafetyCertificateOutlined />,
    color: "#0891b2",
  },
  {
    code: "EMP-PRM01",
    label: "Thăng tiến",
    value: "Đang theo dõi",
    suffix: "",
    icon: <TrophyOutlined />,
    color: "#9333ea",
  },
];

const quickActions = [
  { title: "Hồ sơ", path: "/employee/profile", icon: <UserOutlined /> },
  { title: "Nghỉ phép", path: "/employee/leave", icon: <FileTextOutlined /> },
  { title: "Lương", path: "/employee/payroll", icon: <DollarOutlined /> },
  { title: "Đào tạo", path: "/employee/training", icon: <TeamOutlined /> },
];

const EmployeeHome = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const displayName = profile?.full_name || profile?.email || "Nhân viên";

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Row gutter={[16, 16]} align="stretch">
        <Col xs={24}>
          <Card variant="borderless" style={{ ...cardStyle, height: "100%" }}>
            <Row gutter={[16, 16]} align="middle">
              <Col flex="72px">
                <Avatar
                  size={64}
                  icon={<UserOutlined />}
                  style={{ background: "#2563eb" }}
                />
              </Col>
              <Col flex="auto">
                <Tag color="blue">Employee Portal</Tag>
                <Title level={3} style={{ margin: "6px 0 4px" }}>
                  Xin chào, {displayName}
                </Title>
                <Text type="secondary">
                  {profile?.department || "Phòng ban chưa cập nhật"} ·{" "}
                  {profile?.position || "Chức vụ chưa cập nhật"}
                </Text>
              </Col>
              <Col xs={24} md="220px">
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  block
                  onClick={() => navigate("/employee/profile")}
                >
                  Cập nhật hồ sơ
                </Button>
              </Col>
            </Row>
          </Card>
        </Col>

      </Row>

      <Row gutter={[12, 12]}>
        {moduleCards.map((item) => (
          <Col xs={24} sm={12} xl={6} key={item.code}>
            <Card
              variant="borderless"
              size="small"
              style={{ ...cardStyle, height: "100%" }}
            >
              <Space align="center" size={12}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 8,
                    display: "grid",
                    placeItems: "center",
                    color: item.color,
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    fontSize: 18,
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {item.code}
                  </Text>
                  <div style={{ fontWeight: 700, marginTop: 2 }}>{item.label}</div>
                  <Text>
                    {item.value} {item.suffix}
                  </Text>
                </div>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15}>
          <Card
            title="Thao tác nhanh"
            variant="borderless"
            size="small"
            style={{ ...cardStyle, height: "100%" }}
          >
            <Row gutter={[10, 10]}>
              {quickActions.map((action) => (
                <Col xs={12} md={6} key={action.path}>
                  <Button
                    block
                    size="large"
                    icon={action.icon}
                    onClick={() => navigate(action.path)}
                    style={{
                      height: 52,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 600,
                    }}
                  >
                    {action.title}
                  </Button>
                </Col>
              ))}
            </Row>

            <Row gutter={[12, 12]} style={{ marginTop: 14 }}>
              <Col xs={24} md={12}>
                <Card size="small" variant="borderless" style={{ background: "#f8fafc" }}>
                  <Statistic title="Đơn nghỉ phép" value={1} suffix="chờ duyệt" />
                </Card>
              </Col>
              <Col xs={24} md={12}>
                <Card size="small" variant="borderless" style={{ background: "#f8fafc" }}>
                  <Statistic title="Khóa đào tạo" value={2} suffix="đang học" />
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} lg={9}>
          <Card
            title="Hồ sơ từ bảng profiles"
            variant="borderless"
            size="small"
            style={{ ...cardStyle, height: "100%" }}
          >
            <Descriptions
              size="small"
              column={1}
              items={[
                {
                  key: "full_name",
                  label: "Họ tên",
                  children: <Text strong>{displayName}</Text>,
                },
                {
                  key: "email",
                  label: "Email",
                  children: profile?.email || "Chưa cập nhật",
                },
                {
                  key: "department",
                  label: "Phòng ban",
                  children: profile?.department || "Chưa cập nhật",
                },
                {
                  key: "position",
                  label: "Chức vụ",
                  children: profile?.position || "Chưa cập nhật",
                },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={9}>
          <Card
            title="Tình trạng cá nhân"
            variant="borderless"
            size="small"
            style={{ ...cardStyle, height: "100%" }}
          >
            <Space direction="vertical" size={10} style={{ width: "100%" }}>
              <Statistic
                title="Mức hoàn thiện hồ sơ"
                value={82}
                suffix="%"
                prefix={<IdcardOutlined />}
              />
              <Progress percent={82} size="small" />
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={15}>
          <Card
            title="Dòng hoạt động"
            variant="borderless"
            size="small"
            style={{ ...cardStyle, height: "100%" }}
          >
            <Timeline
              style={{ marginTop: 6 }}
              items={[
                {
                  dot: <CheckCircleOutlined style={{ color: "#16a34a" }} />,
                  children: "Admin đã cập nhật bảng lương tháng gần nhất.",
                },
                {
                  dot: <ClockCircleOutlined style={{ color: "#f59e0b" }} />,
                  children: "Đơn nghỉ phép của bạn đang chờ phê duyệt.",
                },
                {
                  dot: <TeamOutlined style={{ color: "#2563eb" }} />,
                  children: "Khóa đào tạo nội bộ đang mở đăng ký.",
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

export default EmployeeHome;
