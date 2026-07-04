import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  FileSearchOutlined,
  SendOutlined,
  TrophyOutlined,
  UserSwitchOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../../../../context/AuthContext";
import { supabase } from "../../../../services/supabaseClient";

const { Title } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const candidateStatusConfig = {
  Applied: { color: "blue", text: "Đã nộp" },
  Interviewed: { color: "purple", text: "Đang phỏng vấn" },
  Hired: { color: "green", text: "Đã nhận" },
  Rejected: { color: "red", text: "Từ chối" },
};

const positionOptions = [
  { value: "Lập trình viên ReactJS", label: "Lập trình viên ReactJS" },
  { value: "Kỹ sư An ninh mạng", label: "Kỹ sư An ninh mạng" },
  { value: "Chuyên viên Tuyển dụng", label: "Chuyên viên Tuyển dụng" },
  { value: "Thực tập sinh HR", label: "Thực tập sinh HR" },
  { value: "Tech Lead", label: "Tech Lead" },
  { value: "Trưởng nhóm vận hành", label: "Trưởng nhóm vận hành" },
];

const InternalCareerPage = () => {
  const [form] = Form.useForm();
  const { user, profile } = useAuth();
  const employeeId = profile?.id;
  const [applications, setApplications] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchCareerData = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const email = profile?.email || user.email;
      let { data: applicationData, error: applicationError } = await supabase
        .from("candidates")
        .select("*")
        .or(`employee_id.eq.${employeeId},email.eq.${email}`)
        .order("created_at", { ascending: false });

      if (applicationError && /employee_id|schema cache|column/i.test(applicationError.message)) {
        const fallback = await supabase
          .from("candidates")
          .select("*")
          .eq("email", email)
          .order("created_at", { ascending: false });
        applicationData = fallback.data;
        applicationError = fallback.error;
      }

      if (applicationError) throw applicationError;

      const { data: promotionData, error: promotionError } = await supabase
        .from("promotions")
        .select("id, employee_id, promotion_date, old_position, new_position, old_salary, new_salary, reason, created_at")
        .eq("employee_id", employeeId)
        .order("promotion_date", { ascending: false });

      if (promotionError) throw promotionError;
      setApplications(applicationData || []);
      setPromotions(promotionData || []);
    } catch (error) {
      message.error("Lỗi tải dữ liệu ứng tuyển/thăng tiến: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    form.setFieldsValue({
      full_name: profile?.full_name,
      email: profile?.email || user?.email,
      phone: profile?.phone,
      current_position: profile?.position,
      current_department: profile?.department,
    });
  }, [form, profile, user]);

  useEffect(() => {
    fetchCareerData();
  }, [employeeId, profile?.email]);

  useEffect(() => {
    if (!employeeId) return undefined;

    const candidatesChannel = supabase
      .channel(`employee-internal-candidates-${employeeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "candidates" },
        () => fetchCareerData()
      )
      .subscribe();

    const promotionsChannel = supabase
      .channel(`employee-promotions-${employeeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "promotions", filter: `employee_id=eq.${employeeId}` },
        () => fetchCareerData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(candidatesChannel);
      supabase.removeChannel(promotionsChannel);
    };
  }, [employeeId, profile?.email]);

  const summary = useMemo(() => {
    return {
      applications: applications.length,
      activeApplications: applications.filter((item) => !["Hired", "Rejected"].includes(item.status)).length,
      promotions: promotions.length,
    };
  }, [applications, promotions]);

  const handleSubmitApplication = async (values) => {
    if (!employeeId) {
      message.error("Không tìm thấy hồ sơ nhân viên trong bảng profiles.");
      return;
    }
    setSubmitting(true);

    try {
      const extendedPayload = {
        employee_id: employeeId,
        candidate_type: "Internal",
        full_name: values.full_name,
        email: values.email,
        phone: values.phone,
        position_applied: values.position_applied,
        status: "Applied",
        internal_note: values.internal_note || null,
      };

      const fallbackPayload = {
        full_name: values.full_name,
        email: values.email,
        phone: values.phone,
        position_applied: values.position_applied,
        status: "Applied",
      };

      let { error } = await supabase.from("candidates").insert([extendedPayload]);

      if (error && /employee_id|candidate_type|internal_note|schema cache|column/i.test(error.message)) {
        const fallback = await supabase.from("candidates").insert([fallbackPayload]);
        error = fallback.error;
      }

      if (error) throw error;
      message.success("Đã gửi hồ sơ ứng tuyển nội bộ đến Admin/HR.");
      form.resetFields(["position_applied", "internal_note"]);
      fetchCareerData();
    } catch (error) {
      message.error("Không thể gửi ứng tuyển nội bộ: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const applicationColumns = [
    {
      title: "Vị trí ứng tuyển",
      dataIndex: "position_applied",
      key: "position_applied",
      render: (value) => <Tag color="blue">{value}</Tag>,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const config = candidateStatusConfig[status] || candidateStatusConfig.Applied;
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: "Ngày gửi",
      dataIndex: "created_at",
      key: "created_at",
      render: (value) => (value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "--"),
    },
  ];

  const promotionColumns = [
    { title: "Chức vụ cũ", dataIndex: "old_position", key: "old_position", render: (value) => value || "--" },
    { title: "Chức vụ mới", dataIndex: "new_position", key: "new_position", render: (value) => <Tag color="green">{value}</Tag> },
    {
      title: "Lương mới",
      dataIndex: "new_salary",
      key: "new_salary",
      render: (value) => `${new Intl.NumberFormat("vi-VN").format(value || 0)}đ`,
    },
    {
      title: "Ngày ghi nhận",
      dataIndex: "promotion_date",
      key: "promotion_date",
      render: (value) => (value ? dayjs(value).format("DD/MM/YYYY") : "--"),
    },
    { title: "Lý do", dataIndex: "reason", key: "reason", render: (value) => value || "--" },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>Ứng tuyển nội bộ & thăng tiến</Title>
          </Col>
          <Col>
            <Tag color="blue">EMP-REC01</Tag>
            <Tag color="purple">EMP-PRM01</Tag>
          </Col>
        </Row>
      </Card>

      <Row gutter={[12, 12]}>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Hồ sơ đã nộp" value={summary.applications} prefix={<FileSearchOutlined />} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Đang xử lý" value={summary.activeApplications} prefix={<UserSwitchOutlined />} valueStyle={{ color: "#2563eb" }} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Lần thăng tiến" value={summary.promotions} prefix={<TrophyOutlined />} valueStyle={{ color: "#16a34a" }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={9}>
          <Card title="Gửi ứng tuyển nội bộ" variant="borderless" style={cardStyle}>
            <Form form={form} layout="vertical" onFinish={handleSubmitApplication}>
              <Form.Item name="full_name" label="Họ tên" rules={[{ required: true }]}>
                <Input disabled />
              </Form.Item>
              <Form.Item name="email" label="Email" rules={[{ required: true, type: "email" }]}>
                <Input disabled />
              </Form.Item>
              <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true, message: "Vui lòng bổ sung số điện thoại." }]}>
                <Input placeholder="09..." />
              </Form.Item>
              <Form.Item name="position_applied" label="Vị trí muốn ứng tuyển" rules={[{ required: true, message: "Vui lòng chọn vị trí." }]}>
                <Select placeholder="Chọn vị trí nội bộ" options={positionOptions} />
              </Form.Item>
              <Form.Item name="internal_note" label="Lý do ứng tuyển">
                <Input.TextArea rows={3} placeholder="Nêu ngắn gọn kinh nghiệm, mong muốn hoặc lý do ứng tuyển" />
              </Form.Item>
              <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={submitting} block>
                Gửi hồ sơ nội bộ
              </Button>
            </Form>
          </Card>
        </Col>

        <Col xs={24} xl={15}>
          <Space direction="vertical" size={16} style={{ width: "100%" }}>
            <Card title="Hồ sơ ứng tuyển của tôi" variant="borderless" style={cardStyle}>
              <Table
                columns={applicationColumns}
                dataSource={applications}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 5 }}
                locale={{ emptyText: <Empty description="Bạn chưa gửi hồ sơ ứng tuyển nội bộ" /> }}
              />
            </Card>

            <Card title="Lịch sử thăng tiến" variant="borderless" style={cardStyle}>
              <Table
                columns={promotionColumns}
                dataSource={promotions}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 5 }}
                locale={{ emptyText: <Empty description="Chưa có lịch sử thăng tiến" /> }}
              />
            </Card>
          </Space>
        </Col>
      </Row>
    </Space>
  );
};

export default InternalCareerPage;
