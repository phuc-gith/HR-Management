import React, { useEffect, useMemo, useState } from "react";
import { Button, Card, Col, Empty, Form, Input, Row, Select, Space, Statistic, Table, Tag, Timeline, Typography, message } from "antd";
import { BellOutlined, SendOutlined, ToolOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../../../../context/AuthContext";
import { supabase } from "../../../../services/supabaseClient";

const { Title, Text, Paragraph } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const statusConfig = {
  Open: { color: "orange", text: "Mới gửi" },
  Processing: { color: "blue", text: "Đang xử lý" },
  Resolved: { color: "green", text: "Đã xử lý" },
  Closed: { color: "default", text: "Đã đóng" },
};

const priorityConfig = {
  Low: { color: "default", text: "Thấp" },
  Medium: { color: "blue", text: "Trung bình" },
  High: { color: "orange", text: "Cao" },
  Urgent: { color: "red", text: "Khẩn cấp" },
};

const EmployeeCommunicationPage = () => {
  const { profile } = useAuth();
  const employeeId = profile?.id;
  const [form] = Form.useForm();
  const [announcements, setAnnouncements] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const [{ data: announcementData, error: announcementError }, { data: ticketData, error: ticketError }] = await Promise.all([
        supabase
          .from("announcements")
          .select("id, title, content, created_by, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("tickets")
          .select("id, employee_id, title, description, priority, status, created_at")
          .eq("employee_id", employeeId)
          .order("created_at", { ascending: false }),
      ]);

      if (announcementError) throw announcementError;
      if (ticketError) throw ticketError;
      setAnnouncements(announcementData || []);
      setTickets(ticketData || []);
    } catch (error) {
      message.error("Lỗi tải thông báo/hỗ trợ: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) return undefined;

    const channel = supabase
      .channel(`employee-communication-${employeeId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, () => fetchData())
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tickets", filter: `employee_id=eq.${employeeId}` },
        () => fetchData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeId]);

  const summary = useMemo(() => {
    return {
      announcements: announcements.length,
      openTickets: tickets.filter((item) => ["Open", "Processing"].includes(item.status)).length,
      resolvedTickets: tickets.filter((item) => item.status === "Resolved").length,
    };
  }, [announcements, tickets]);

  const handleCreateTicket = async (values) => {
    if (!employeeId) {
      message.error("Không tìm thấy hồ sơ nhân viên trong bảng profiles.");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("tickets").insert([
        {
          employee_id: employeeId,
          title: values.title,
          description: values.description,
          priority: values.priority || "Medium",
          status: "Open",
        },
      ]);

      if (error) throw error;
      message.success("Đã gửi ticket hỗ trợ đến Admin/HR.");
      form.resetFields();
      fetchData();
    } catch (error) {
      message.error("Không thể gửi ticket: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const ticketColumns = [
    { title: "Tiêu đề", dataIndex: "title", key: "title", render: (value) => <Text strong>{value}</Text> },
    {
      title: "Ưu tiên",
      dataIndex: "priority",
      key: "priority",
      render: (priority) => {
        const config = priorityConfig[priority] || priorityConfig.Medium;
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const config = statusConfig[status] || statusConfig.Open;
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    { title: "Ngày gửi", dataIndex: "created_at", key: "created_at", render: (value) => (value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "--") },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>Thông báo & hỗ trợ</Title>
          </Col>
          <Col>
            <Tag color="blue">EMP-NTF01</Tag>
            <Tag color="purple">EMP-SPT01</Tag>
          </Col>
        </Row>
      </Card>

      <Row gutter={[12, 12]}>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Thông báo" value={summary.announcements} prefix={<BellOutlined />} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Ticket đang xử lý" value={summary.openTickets} prefix={<ToolOutlined />} valueStyle={{ color: "#2563eb" }} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Ticket đã xử lý" value={summary.resolvedTickets} prefix={<ToolOutlined />} valueStyle={{ color: "#16a34a" }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={10}>
          <Card title="Gửi ticket hỗ trợ" variant="borderless" style={cardStyle}>
            <Form form={form} layout="vertical" onFinish={handleCreateTicket} initialValues={{ priority: "Medium" }}>
              <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: "Vui lòng nhập tiêu đề." }]}>
                <Input placeholder="Ví dụ: Không truy cập được bảng lương" />
              </Form.Item>
              <Form.Item name="priority" label="Mức độ ưu tiên">
                <Select
                  options={[
                    { value: "Low", label: "Thấp" },
                    { value: "Medium", label: "Trung bình" },
                    { value: "High", label: "Cao" },
                    { value: "Urgent", label: "Khẩn cấp" },
                  ]}
                />
              </Form.Item>
              <Form.Item name="description" label="Mô tả" rules={[{ required: true, message: "Vui lòng mô tả vấn đề." }]}>
                <Input.TextArea rows={4} placeholder="Mô tả ngắn gọn vấn đề cần hỗ trợ" />
              </Form.Item>
              <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={submitting} block>
                Gửi ticket
              </Button>
            </Form>
          </Card>
        </Col>

        <Col xs={24} xl={14}>
          <Space direction="vertical" size={16} style={{ width: "100%" }}>
            <Card title="Thông báo từ Admin" variant="borderless" style={cardStyle} loading={loading}>
              {announcements.length ? (
                <Timeline
                  items={announcements.map((item) => ({
                    dot: <BellOutlined style={{ color: "#2563eb" }} />,
                    children: (
                      <Space direction="vertical" size={4}>
                        <Text strong>{item.title}</Text>
                        <Paragraph style={{ marginBottom: 0 }}>{item.content}</Paragraph>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {item.created_by || "Admin"} - {dayjs(item.created_at).format("DD/MM/YYYY HH:mm")}
                        </Text>
                      </Space>
                    ),
                  }))}
                />
              ) : (
                <Empty description="Chưa có thông báo nào" />
              )}
            </Card>

            <Card title="Ticket của tôi" variant="borderless" style={cardStyle}>
              <Table
                columns={ticketColumns}
                dataSource={tickets}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 5 }}
                locale={{ emptyText: <Empty description="Bạn chưa gửi ticket hỗ trợ" /> }}
              />
            </Card>
          </Space>
        </Col>
      </Row>
    </Space>
  );
};

export default EmployeeCommunicationPage;
