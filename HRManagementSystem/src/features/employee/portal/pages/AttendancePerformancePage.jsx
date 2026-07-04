import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Card,
  Col,
  DatePicker,
  Progress,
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
  ClockCircleOutlined,
  DollarOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../../../../context/AuthContext";
import { supabase } from "../../../../services/supabaseClient";

const { Title, Text } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const STANDARD_WORKING_DAYS = 26;
const performanceTable = "performance_reviews";

const statusConfig = {
  Present: { color: "success", text: "Đủ công" },
  Late: { color: "warning", text: "Đi muộn" },
  Absent: { color: "error", text: "Vắng" },
  "On Leave": { color: "purple", text: "Nghỉ phép" },
};

const formatCurrency = (value) =>
  `${new Intl.NumberFormat("vi-VN").format(Number(value || 0))}đ`;

const formatTime = (value) => {
  if (!value) return "--:--";
  const parsed = dayjs(value, "HH:mm:ssZ");
  return parsed.isValid() ? parsed.format("HH:mm") : value.slice(0, 5);
};

const AttendancePerformancePage = () => {
  const { profile } = useAuth();
  const employeeId = profile?.id;
  const [selectedMonth, setSelectedMonth] = useState(dayjs());
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [payroll, setPayroll] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!employeeId) return;

      setLoading(true);
      const startOfMonth = selectedMonth.startOf("month").format("YYYY-MM-DD");
      const endOfMonth = selectedMonth.endOf("month").format("YYYY-MM-DD");
      const payrollMonth = selectedMonth.format("YYYY-MM");

      try {
        const { data: attendanceData, error: attendanceError } = await supabase
          .from("attendance")
          .select("id, employee_id, check_date, check_in, check_out, status")
          .eq("employee_id", employeeId)
          .gte("check_date", startOfMonth)
          .lte("check_date", endOfMonth)
          .order("check_date", { ascending: false });

        if (attendanceError) throw attendanceError;
        setAttendanceRows(attendanceData || []);

        const { data: payrollData, error: payrollError } = await supabase
          .from("payroll")
          .select("id, payroll_month, base_salary, allowances, deductions, net_salary, status")
          .eq("employee_id", employeeId)
          .eq("payroll_month", payrollMonth)
          .maybeSingle();

        if (payrollError) throw payrollError;
        setPayroll(payrollData || null);

        const { data: reviewData, error: reviewError } = await supabase
          .from(performanceTable)
          .select("id, review_month, score, rating, summary, reviewer_name, created_at")
          .eq("employee_id", employeeId)
          .eq("review_month", payrollMonth)
          .order("created_at", { ascending: false });

        if (reviewError) {
          setReviews([]);
        } else {
          setReviews(reviewData || []);
        }
      } catch (error) {
        message.error("Lỗi tải dữ liệu công và hiệu suất: " + error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedMonth, employeeId]);

  const summary = useMemo(() => {
    const present = attendanceRows.filter((item) => item.status === "Present").length;
    const late = attendanceRows.filter((item) => item.status === "Late").length;
    const absent = attendanceRows.filter((item) => item.status === "Absent").length;
    const leave = attendanceRows.filter((item) => item.status === "On Leave").length;
    const paidDays = present + late;
    const attendanceRate = Math.round((paidDays / STANDARD_WORKING_DAYS) * 100);
    const latestReview = reviews[0] || null;

    return {
      present,
      late,
      absent,
      leave,
      paidDays,
      attendanceRate: Math.min(attendanceRate, 100),
      latestReview,
    };
  }, [attendanceRows, reviews]);

  const attendanceColumns = [
    {
      title: "Ngày",
      dataIndex: "check_date",
      key: "check_date",
      render: (value) => dayjs(value).format("DD/MM/YYYY"),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const config = statusConfig[status] || { color: "default", text: "Chưa rõ" };
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: "Giờ vào",
      dataIndex: "check_in",
      key: "check_in",
      render: formatTime,
    },
    {
      title: "Giờ ra",
      dataIndex: "check_out",
      key: "check_out",
      render: formatTime,
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>
              Chấm công, thưởng và hiệu suất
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

      <Row gutter={[12, 12]}>
        <Col xs={24} md={12} xl={6}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic
              title="Ngày tính công"
              value={summary.paidDays}
              suffix={`/ ${STANDARD_WORKING_DAYS}`}
              prefix={<CalendarOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic
              title="Đi muộn"
              value={summary.late}
              suffix="lần"
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: summary.late ? "#d97706" : "#16a34a" }}
            />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic
              title="Thưởng/phụ cấp"
              value={payroll?.allowances || 0}
              formatter={formatCurrency}
              prefix={<DollarOutlined />}
              valueStyle={{ color: "#16a34a" }}
            />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic
              title="Điểm hiệu suất"
              value={summary.latestReview?.score ?? 0}
              suffix="/ 100"
              prefix={<TrophyOutlined />}
              valueStyle={{ color: "#2563eb" }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={15}>
          <Card
            title="Bảng chấm công cá nhân"
            variant="borderless"
            style={cardStyle}
          >
            <Table
              columns={attendanceColumns}
              dataSource={attendanceRows}
              rowKey="id"
              loading={loading}
              size="middle"
              pagination={{ pageSize: 8 }}
            />
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Space direction="vertical" size={16} style={{ width: "100%" }}>
            <Card title="Liên kết lương thưởng" variant="borderless" style={cardStyle}>
              {payroll ? (
                <Space direction="vertical" size={12} style={{ width: "100%" }}>
                  <Row justify="space-between">
                    <Text type="secondary">Lương cơ bản</Text>
                    <Text strong>{formatCurrency(payroll.base_salary)}</Text>
                  </Row>
                  <Row justify="space-between">
                    <Text type="secondary">Thưởng/phụ cấp</Text>
                    <Text strong style={{ color: "#16a34a" }}>
                      +{formatCurrency(payroll.allowances)}
                    </Text>
                  </Row>
                  <Row justify="space-between">
                    <Text type="secondary">Khấu trừ/phạt</Text>
                    <Text strong style={{ color: "#dc2626" }}>
                      -{formatCurrency(payroll.deductions)}
                    </Text>
                  </Row>
                  <Row justify="space-between">
                    <Text strong>Thực lĩnh</Text>
                    <Text strong style={{ color: "#2563eb", fontSize: 18 }}>
                      {formatCurrency(payroll.net_salary)}
                    </Text>
                  </Row>
                  <Tag color="blue">{payroll.status || "Calculated"}</Tag>
                </Space>
              ) : (
                <Alert
                  type="info"
                  showIcon
                  message="Chưa có phiếu lương tháng này"
                />
              )}
            </Card>

            <Card title="Tổng quan hiệu suất" variant="borderless" style={cardStyle}>
              <Space direction="vertical" size={12} style={{ width: "100%" }}>
                <Progress
                  percent={summary.attendanceRate}
                  status={summary.attendanceRate >= 85 ? "success" : "active"}
                />
                <Row gutter={8}>
                  <Col span={8}>
                    <Tag color="success">Đủ công: {summary.present}</Tag>
                  </Col>
                  <Col span={8}>
                    <Tag color="warning">Muộn: {summary.late}</Tag>
                  </Col>
                  <Col span={8}>
                    <Tag color="error">Vắng: {summary.absent}</Tag>
                  </Col>
                </Row>
                {summary.latestReview ? (
                  <Alert
                    type="success"
                    showIcon
                    message={summary.latestReview.rating || "Đã đánh giá"}
                  />
                ) : (
                  <Alert
                    type="info"
                    showIcon
                    message="Chưa có đánh giá hiệu suất"
                  />
                )}
              </Space>
            </Card>
          </Space>
        </Col>
      </Row>
    </Space>
  );
};

export default AttendancePerformancePage;
