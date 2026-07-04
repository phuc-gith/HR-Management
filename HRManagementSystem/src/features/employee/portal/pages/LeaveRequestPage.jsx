import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  Col,
  DatePicker,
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
  CalendarOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  SendOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../../../../context/AuthContext";
import { supabase } from "../../../../services/supabaseClient";

const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const statusConfig = {
  Pending: { color: "orange", text: "Chờ duyệt" },
  Approved: { color: "green", text: "Đã duyệt" },
  Rejected: { color: "red", text: "Từ chối" },
};

const leaveTypeOptions = [
  { value: "Nghỉ phép năm", label: "Nghỉ phép năm" },
  { value: "Nghỉ ốm", label: "Nghỉ ốm" },
  { value: "Nghỉ việc riêng", label: "Nghỉ việc riêng" },
  { value: "Nghỉ không lương", label: "Nghỉ không lương" },
  { value: "Nghỉ thai sản", label: "Nghỉ thai sản" },
];

const LeaveRequestPage = () => {
  const [form] = Form.useForm();
  const { profile } = useAuth();
  const employeeId = profile?.id;
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("leave_requests")
        .select("id, employee_id, leave_type, start_date, end_date, reason, status, created_at")
        .eq("employee_id", employeeId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      message.error("Lỗi tải lịch sử nghỉ phép: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) return undefined;

    const channel = supabase
      .channel(`employee-leave-requests-${employeeId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "leave_requests",
          filter: `employee_id=eq.${employeeId}`,
        },
        () => fetchRequests()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeId]);

  const summary = useMemo(() => {
    const pending = requests.filter((item) => item.status === "Pending").length;
    const approved = requests.filter((item) => item.status === "Approved").length;
    const rejected = requests.filter((item) => item.status === "Rejected").length;
    const approvedDays = requests
      .filter((item) => item.status === "Approved")
      .reduce((total, item) => {
        const start = dayjs(item.start_date);
        const end = dayjs(item.end_date);
        return total + end.diff(start, "day") + 1;
      }, 0);

    return { pending, approved, rejected, approvedDays };
  }, [requests]);

  const handleSubmit = async (values) => {
    if (!employeeId) {
      message.error("Không tìm thấy hồ sơ nhân viên trong bảng profiles.");
      return;
    }
    const [startDate, endDate] = values.date_range;
    setSubmitting(true);

    try {
      const { error } = await supabase.from("leave_requests").insert([
        {
          employee_id: employeeId,
          leave_type: values.leave_type,
          start_date: startDate.format("YYYY-MM-DD"),
          end_date: endDate.format("YYYY-MM-DD"),
          reason: values.reason,
          status: "Pending",
        },
      ]);

      if (error) throw error;
      message.success("Đã gửi đơn nghỉ phép đến Admin.");
      form.resetFields();
      fetchRequests();
    } catch (error) {
      message.error("Không thể gửi đơn nghỉ phép: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: "Loại nghỉ",
      dataIndex: "leave_type",
      key: "leave_type",
      render: (type) => <Tag color="purple">{type}</Tag>,
    },
    {
      title: "Thời gian",
      key: "duration",
      render: (_, record) => {
        const start = dayjs(record.start_date);
        const end = dayjs(record.end_date);
        const days = end.diff(start, "day") + 1;
        return (
          <Space direction="vertical" size={0}>
            <Text>{start.format("DD/MM/YYYY")} - {end.format("DD/MM/YYYY")}</Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {days} ngày
            </Text>
          </Space>
        );
      },
    },
    {
      title: "Lý do",
      dataIndex: "reason",
      key: "reason",
      ellipsis: true,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const config = statusConfig[status] || statusConfig.Pending;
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

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>
              Nộp đơn nghỉ phép
            </Title>
          </Col>
          <Col>
            <Tag color="blue">EMP-LEA01</Tag>
          </Col>
        </Row>
      </Card>

      <Row gutter={[12, 12]}>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Chờ duyệt" value={summary.pending} prefix={<ClockCircleOutlined />} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Đã duyệt" value={summary.approved} prefix={<FileTextOutlined />} valueStyle={{ color: "#16a34a" }} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Số ngày nghỉ đã duyệt" value={summary.approvedDays} suffix="ngày" prefix={<CalendarOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={9}>
          <Card title="Tạo đơn mới" variant="borderless" style={cardStyle}>
            <Form form={form} layout="vertical" onFinish={handleSubmit}>
              <Form.Item
                name="leave_type"
                label="Loại hình nghỉ"
                rules={[{ required: true, message: "Vui lòng chọn loại nghỉ." }]}
              >
                <Select placeholder="Chọn loại nghỉ" options={leaveTypeOptions} />
              </Form.Item>

              <Form.Item
                name="date_range"
                label="Thời gian nghỉ"
                rules={[{ required: true, message: "Vui lòng chọn thời gian nghỉ." }]}
              >
                <RangePicker style={{ width: "100%" }} format="DD/MM/YYYY" />
              </Form.Item>

              <Form.Item
                name="reason"
                label="Lý do"
                rules={[
                  { required: true, message: "Vui lòng nhập lý do nghỉ." },
                  { min: 8, message: "Lý do nên có ít nhất 8 ký tự." },
                ]}
              >
                <Input.TextArea rows={4} placeholder="Mô tả ngắn gọn lý do xin nghỉ" />
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                icon={<SendOutlined />}
                loading={submitting}
                block
              >
                Gửi đơn đến Admin
              </Button>
            </Form>
          </Card>
        </Col>

        <Col xs={24} xl={15}>
          <Card title="Lịch sử đơn nghỉ phép" variant="borderless" style={cardStyle}>
            <Table
              columns={columns}
              dataSource={requests}
              rowKey="id"
              loading={loading}
              pagination={{ pageSize: 6 }}
            />
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

export default LeaveRequestPage;
