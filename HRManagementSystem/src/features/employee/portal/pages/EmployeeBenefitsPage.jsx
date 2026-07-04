import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  Col,
  Empty,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import { DollarOutlined, GiftOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import { useAuth } from "../../../../context/AuthContext";
import { supabase } from "../../../../services/supabaseClient";

const { Title, Text } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const formatCurrency = (value) =>
  `${new Intl.NumberFormat("vi-VN").format(Number(value || 0))}đ`;

const EmployeeBenefitsPage = () => {
  const { profile } = useAuth();
  const employeeId = profile?.id;
  const [benefits, setBenefits] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchBenefits = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("employee_benefits")
        .select(`
          id,
          employee_id,
          benefit_id,
          benefits:benefit_id (
            id,
            title,
            amount,
            description
          )
        `)
        .eq("employee_id", employeeId);

      if (error) throw error;
      setBenefits(data || []);
    } catch (error) {
      message.error("Lỗi tải dữ liệu phúc lợi: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBenefits();
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) return undefined;

    const channel = supabase
      .channel(`employee-benefits-${employeeId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "employee_benefits",
          filter: `employee_id=eq.${employeeId}`,
        },
        () => fetchBenefits()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeId]);

  const summary = useMemo(() => {
    const totalAmount = benefits.reduce(
      (total, item) => total + Number(item.benefits?.amount || 0),
      0
    );

    return {
      count: benefits.length,
      totalAmount,
      averageAmount: benefits.length ? Math.round(totalAmount / benefits.length) : 0,
    };
  }, [benefits]);

  const columns = [
    {
      title: "Gói phúc lợi",
      key: "title",
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Text strong>{record.benefits?.title || "Chưa có tên phúc lợi"}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.benefits?.description || "Không có mô tả điều kiện áp dụng"}
          </Text>
        </Space>
      ),
    },
    {
      title: "Giá trị",
      key: "amount",
      width: 180,
      render: (_, record) => (
        <Text strong style={{ color: "#16a34a" }}>
          +{formatCurrency(record.benefits?.amount)}
        </Text>
      ),
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 150,
      render: () => <Tag color="green">Đang áp dụng</Tag>,
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>
              Phúc lợi cá nhân
            </Title>
          </Col>
          <Col>
            <Tag color="blue">EMP-BEN01</Tag>
          </Col>
        </Row>
      </Card>

      <Row gutter={[12, 12]}>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic
              title="Số gói đang hưởng"
              value={summary.count}
              suffix="gói"
              prefix={<GiftOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic
              title="Tổng giá trị phúc lợi"
              value={summary.totalAmount}
              formatter={formatCurrency}
              prefix={<DollarOutlined />}
              valueStyle={{ color: "#16a34a" }}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic
              title="Giá trị trung bình"
              value={summary.averageAmount}
              formatter={formatCurrency}
              prefix={<SafetyCertificateOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24}>
          <Card title="Danh sách phúc lợi được áp dụng" variant="borderless" style={cardStyle}>
            <Table
              columns={columns}
              dataSource={benefits}
              rowKey="id"
              loading={loading}
              pagination={{ pageSize: 6 }}
              locale={{
                emptyText: <Empty description="Bạn chưa được áp dụng gói phúc lợi nào" />,
              }}
            />
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

export default EmployeeBenefitsPage;
