import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Card,
  Col,
  DatePicker,
  Empty,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  CalendarOutlined,
  InfoCircleOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../../../../context/AuthContext";
import { supabase } from "../../../../services/supabaseClient";

const { Title, Text } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const formatCurrency = (value) =>
  `${new Intl.NumberFormat("vi-VN").format(Number(value || 0))}đ`;

const EmployeePayroll = () => {
  const { profile } = useAuth();
  const employeeId = profile?.id;
  const [selectedMonth, setSelectedMonth] = useState(dayjs());
  const [payroll, setPayroll] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchPayroll = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("payroll")
        .select("id, employee_id, payroll_month, base_salary, allowances, deductions, net_salary, status")
        .eq("employee_id", employeeId)
        .eq("payroll_month", selectedMonth.format("YYYY-MM"))
        .maybeSingle();

      if (error) throw error;
      setPayroll(data || null);
    } catch (error) {
      message.error("Lỗi tải phiếu lương: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayroll();
  }, [employeeId, selectedMonth]);

  useEffect(() => {
    if (!employeeId) return undefined;

    const channel = supabase
      .channel(`employee-payroll-${employeeId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payroll",
          filter: `employee_id=eq.${employeeId}`,
        },
        () => fetchPayroll()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeId, selectedMonth]);

  const payrollRows = useMemo(() => (payroll ? [payroll] : []), [payroll]);

  const columns = [
    {
      title: "Tháng lương",
      dataIndex: "payroll_month",
      key: "payroll_month",
      render: (text) => (
        <Text strong>
          <CalendarOutlined /> {text}
        </Text>
      ),
    },
    {
      title: "Lương cơ bản",
      dataIndex: "base_salary",
      key: "base_salary",
      render: formatCurrency,
    },
    {
      title: "Phúc lợi / Phụ cấp",
      dataIndex: "allowances",
      key: "allowances",
      render: (value) => <Text style={{ color: "#059669" }}>+{formatCurrency(value)}</Text>,
    },
    {
      title: "Khấu trừ / Phạt",
      dataIndex: "deductions",
      key: "deductions",
      render: (value) => <Text style={{ color: "#ef4444" }}>-{formatCurrency(value)}</Text>,
    },
    {
      title: "Thực lĩnh",
      dataIndex: "net_salary",
      key: "net_salary",
      render: (value) => (
        <Text strong style={{ color: "#2563eb" }}>
          {formatCurrency(value)}
        </Text>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status) => <Tag color="blue">{status || "Calculated"}</Tag>,
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>
              Tra cứu phiếu lương cá nhân
            </Title>
          </Col>
          <Col>
            <DatePicker
              picker="month"
              value={selectedMonth}
              onChange={(date) => date && setSelectedMonth(date)}
              format="MM/YYYY"
              allowClear={false}
            />
          </Col>
        </Row>
      </Card>

      {!payroll && (
        <Alert
          message={`Chưa có phiếu lương tháng ${selectedMonth.format("MM/YYYY")}`}
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
        />
      )}

      <Row gutter={[12, 12]}>
        <Col xs={24} sm={8}>
          <Card variant="borderless" style={cardStyle}>
            <Statistic title="Lương cơ bản" value={payroll?.base_salary || 0} formatter={formatCurrency} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card variant="borderless" style={cardStyle}>
            <Statistic
              title="Phụ cấp / phúc lợi"
              value={payroll?.allowances || 0}
              formatter={formatCurrency}
              prefix={<Text style={{ color: "#10b981" }}>+</Text>}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card variant="borderless" style={cardStyle}>
            <Statistic
              title="Khấu trừ"
              value={payroll?.deductions || 0}
              formatter={formatCurrency}
              prefix={<Text style={{ color: "#ef4444" }}>-</Text>}
            />
          </Card>
        </Col>
        <Col span={24}>
          <Card variant="borderless" style={{ ...cardStyle, background: "#eff6ff" }}>
            <Row justify="space-between" align="middle" gutter={[12, 12]}>
              <Col>
                <Text strong style={{ color: "#1e3a8a" }}>
                  THỰC LĨNH CHUYỂN KHOẢN
                </Text>
              </Col>
              <Col>
                <Text strong style={{ color: "#2563eb", fontSize: 24 }}>
                  {formatCurrency(payroll?.net_salary)}
                </Text>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      <Card
        variant="borderless"
        style={cardStyle}
        title={
          <span>
            <SafetyCertificateOutlined style={{ color: "#2563eb" }} /> Chi tiết phiếu lương
          </span>
        }
      >
        <Table
          columns={columns}
          dataSource={payrollRows}
          rowKey="id"
          loading={loading}
          pagination={false}
          locale={{ emptyText: <Empty description="Chưa có dữ liệu lương cho tháng đã chọn" /> }}
        />
      </Card>
    </Space>
  );
};

export default EmployeePayroll;
