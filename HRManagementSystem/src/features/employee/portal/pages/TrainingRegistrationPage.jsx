import React, { useEffect, useMemo, useState } from "react";
import { Button, Card, Col, Empty, Row, Space, Statistic, Table, Tag, Typography, message } from "antd";
import { CheckCircleOutlined, ClockCircleOutlined, SendOutlined, TeamOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../../../../context/AuthContext";
import { supabase } from "../../../../services/supabaseClient";

const { Title, Text } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const statusConfig = {
  Pending: { color: "orange", text: "Chờ duyệt" },
  "In Progress": { color: "blue", text: "Đang học" },
  Completed: { color: "green", text: "Hoàn thành" },
  Rejected: { color: "red", text: "Từ chối" },
};

const TrainingRegistrationPage = () => {
  const { profile } = useAuth();
  const employeeId = profile?.id;
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submittingCourseId, setSubmittingCourseId] = useState(null);

  const fetchData = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const [{ data: courseData, error: courseError }, { data: enrollmentData, error: enrollmentError }] = await Promise.all([
        supabase.from("training_courses").select("id, course_name, trainer, start_date, end_date, description, created_at").order("created_at", { ascending: false }),
        supabase
          .from("employee_training")
          .select(`
            id,
            employee_id,
            course_id,
            status,
            enrolled_at,
            training_courses:course_id (course_name, trainer, start_date, end_date)
          `)
          .eq("employee_id", employeeId)
          .order("enrolled_at", { ascending: false }),
      ]);

      if (courseError) throw courseError;
      if (enrollmentError) throw enrollmentError;
      setCourses(courseData || []);
      setEnrollments(enrollmentData || []);
    } catch (error) {
      message.error("Lỗi tải dữ liệu đào tạo: " + error.message);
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
      .channel(`employee-training-${employeeId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "training_courses" }, () => fetchData())
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "employee_training",
          filter: `employee_id=eq.${employeeId}`,
        },
        () => fetchData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeId]);

  const registeredCourseIds = useMemo(() => new Set(enrollments.map((item) => item.course_id)), [enrollments]);

  const summary = useMemo(() => {
    return {
      pending: enrollments.filter((item) => item.status === "Pending").length,
      inProgress: enrollments.filter((item) => item.status === "In Progress").length,
      completed: enrollments.filter((item) => item.status === "Completed").length,
    };
  }, [enrollments]);

  const handleRegister = async (courseId) => {
    if (!employeeId) {
      message.error("Không tìm thấy hồ sơ nhân viên trong bảng profiles.");
      return;
    }
    setSubmittingCourseId(courseId);

    try {
      const { error } = await supabase.from("employee_training").insert([
        {
          employee_id: employeeId,
          course_id: courseId,
          status: "Pending",
        },
      ]);

      if (error) throw error;
      message.success("Đã gửi đăng ký đào tạo đến Admin/HR.");
      fetchData();
    } catch (error) {
      message.error("Không thể gửi đăng ký: " + error.message);
    } finally {
      setSubmittingCourseId(null);
    }
  };

  const courseColumns = [
    { title: "Khóa đào tạo", dataIndex: "course_name", key: "course_name", render: (value) => <Text strong>{value}</Text> },
    { title: "Giảng viên", dataIndex: "trainer", key: "trainer", render: (value) => value || "Chưa cập nhật" },
    {
      title: "Thời gian",
      key: "course_dates",
      render: (_, record) => {
        if (!record.start_date && !record.end_date) return "Chưa cấu hình";
        return `${record.start_date ? dayjs(record.start_date).format("DD/MM/YYYY") : "--"} - ${record.end_date ? dayjs(record.end_date).format("DD/MM/YYYY") : "--"}`;
      },
    },
    { title: "Mô tả", dataIndex: "description", key: "description", ellipsis: true },
    {
      title: "Đăng ký",
      key: "action",
      align: "right",
      render: (_, record) => {
        const registered = registeredCourseIds.has(record.id);
        return (
          <Button
            type={registered ? "default" : "primary"}
            icon={<SendOutlined />}
            disabled={registered}
            loading={submittingCourseId === record.id}
            onClick={() => handleRegister(record.id)}
          >
            {registered ? "Đã đăng ký" : "Đăng ký"}
          </Button>
        );
      },
    },
  ];

  const enrollmentColumns = [
    {
      title: "Khóa đào tạo",
      key: "course",
      render: (_, record) => record.training_courses?.course_name || "Chưa chọn khóa",
    },
    {
      title: "Ngày đăng ký",
      dataIndex: "enrolled_at",
      key: "enrolled_at",
      render: (value) => (value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "--"),
    },
    {
      title: "Tiến độ",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const config = statusConfig[status] || statusConfig.Pending;
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>Đăng ký đào tạo</Title>
          </Col>
          <Col>
            <Tag color="blue">EMP-TRN01</Tag>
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
            <Statistic title="Đang học" value={summary.inProgress} prefix={<TeamOutlined />} valueStyle={{ color: "#2563eb" }} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Hoàn thành" value={summary.completed} prefix={<CheckCircleOutlined />} valueStyle={{ color: "#16a34a" }} />
          </Card>
        </Col>
      </Row>

      <Card title="Khóa đào tạo đang mở" variant="borderless" style={cardStyle}>
        <Table
          columns={courseColumns}
          dataSource={courses}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 5 }}
          locale={{ emptyText: <Empty description="Chưa có khóa đào tạo" /> }}
        />
      </Card>

      <Card title="Đăng ký của tôi" variant="borderless" style={cardStyle}>
        <Table
          columns={enrollmentColumns}
          dataSource={enrollments}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 6 }}
          locale={{ emptyText: <Empty description="Bạn chưa gửi đăng ký đào tạo" /> }}
        />
      </Card>
    </Space>
  );
};

export default TrainingRegistrationPage;
