import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  Col,
  Descriptions,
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
  AuditOutlined,
  CalendarOutlined,
  DollarOutlined,
  FileProtectOutlined,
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

const statusConfig = {
  Active: { color: "green", text: "Đang hiệu lực" },
  Pending: { color: "orange", text: "Chờ hiệu lực" },
  Expired: { color: "default", text: "Hết hạn" },
  Terminated: { color: "red", text: "Đã chấm dứt" },
};

const formatCurrency = (value) =>
  value ? `${new Intl.NumberFormat("vi-VN").format(Number(value || 0))}đ` : "Chưa cấu hình";

const formatDate = (value) => (value ? dayjs(value).format("DD/MM/YYYY") : "Chưa cấu hình");

const getContractStatus = (contract) => {
  const status = contract?.status || "Pending";
  return statusConfig[status] || { color: "blue", text: status };
};

const getDurationDays = (contract) => {
  if (!contract?.start_date || !contract?.end_date) return null;
  return dayjs(contract.end_date).diff(dayjs(contract.start_date), "day") + 1;
};

const getContractSalary = (contract) => contract?.basic_salary || 0;

const EmployeeContractsPage = () => {
  const { profile } = useAuth();
  const employeeId = profile?.id;
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchContracts = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("contracts")
        .select("*")
        .eq("employee_id", employeeId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setContracts(data || []);
    } catch (error) {
      message.error("Lỗi tải hợp đồng lao động: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContracts();
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) return undefined;

    const channel = supabase
      .channel(`employee-contracts-${employeeId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "contracts",
          filter: `employee_id=eq.${employeeId}`,
        },
        () => fetchContracts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeId]);

  const activeContract = useMemo(() => {
    return contracts.find((item) => item.status === "Active") || contracts[0] || null;
  }, [contracts]);

  const summary = useMemo(() => {
    const active = contracts.filter((item) => item.status === "Active").length;
    const expired = contracts.filter((item) => item.status === "Expired").length;
    const latestSalary = getContractSalary(activeContract) || profile?.base_salary || 0;

    return {
      total: contracts.length,
      active,
      expired,
      latestSalary,
    };
  }, [activeContract, contracts, profile]);

  const status = getContractStatus(activeContract);
  const durationDays = getDurationDays(activeContract);

  const columns = [
    {
      title: "Loại hợp đồng",
      dataIndex: "contract_type",
      key: "contract_type",
      render: (value) => <Text strong>{value || "Chưa cấu hình"}</Text>,
    },
    {
      title: "Mã hợp đồng",
      dataIndex: "contract_number",
      key: "contract_number",
      render: (value) => value || "Chưa cấu hình",
    },
    {
      title: "Thời hạn",
      key: "duration",
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text>{formatDate(record.start_date)} - {formatDate(record.end_date)}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {getDurationDays(record) ? `${getDurationDays(record)} ngày` : "Chưa có ngày hiệu lực"}
          </Text>
        </Space>
      ),
    },
    {
      title: "Lương thỏa thuận",
      key: "salary",
      render: (_, record) => (
        <Text strong style={{ color: "#16a34a" }}>
          {formatCurrency(getContractSalary(record))}
        </Text>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (_, record) => {
        const current = getContractStatus(record);
        return <Tag color={current.color}>{current.text}</Tag>;
      },
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>
              Theo dõi hợp đồng lao động
            </Title>
          </Col>
          <Col>
            <Tag color="blue">EMP-CNT01</Tag>
          </Col>
        </Row>
      </Card>

      <Row gutter={[12, 12]}>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Tổng hợp đồng" value={summary.total} suffix="hồ sơ" prefix={<FileProtectOutlined />} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Đang hiệu lực" value={summary.active} suffix="hợp đồng" prefix={<SafetyCertificateOutlined />} valueStyle={{ color: "#16a34a" }} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" variant="borderless" style={cardStyle}>
            <Statistic title="Lương theo hợp đồng" value={summary.latestSalary} formatter={formatCurrency} prefix={<DollarOutlined />} valueStyle={{ color: "#2563eb" }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24}>
          <Card title="Hợp đồng hiện tại" variant="borderless" style={cardStyle}>
            {activeContract ? (
              <Space direction="vertical" size={16} style={{ width: "100%" }}>
                <Row gutter={[12, 12]}>
                  <Col xs={24} md={12}>
                    <Card size="small" variant="borderless" style={{ background: "#f8fafc" }}>
                      <Space align="start">
                        <AuditOutlined style={{ color: "#2563eb", fontSize: 20, marginTop: 3 }} />
                        <div>
                          <Text type="secondary">Loại hợp đồng</Text>
                          <br />
                          <Text strong>{activeContract.contract_type || "Chưa cấu hình"}</Text>
                        </div>
                      </Space>
                    </Card>
                  </Col>
                  <Col xs={24} md={12}>
                    <Card size="small" variant="borderless" style={{ background: "#f8fafc" }}>
                      <Space align="start">
                        <CalendarOutlined style={{ color: "#16a34a", fontSize: 20, marginTop: 3 }} />
                        <div>
                          <Text type="secondary">Thời hạn</Text>
                          <br />
                          <Text strong>{formatDate(activeContract.start_date)} - {formatDate(activeContract.end_date)}</Text>
                        </div>
                      </Space>
                    </Card>
                  </Col>
                </Row>

                <Descriptions
                  bordered
                  size="small"
                  column={{ xs: 1, md: 2 }}
                  items={[
                    {
                      key: "contract_number",
                      label: "Mã hợp đồng",
                      children: activeContract.contract_number || "Chưa cấu hình",
                    },
                    {
                      key: "status",
                      label: "Trạng thái",
                      children: <Tag color={status.color}>{status.text}</Tag>,
                    },
                    {
                      key: "signed_date",
                      label: "Ngày ký",
                      children: formatDate(activeContract.signed_date || activeContract.created_at),
                    },
                    {
                      key: "duration_days",
                      label: "Tổng thời hạn",
                      children: durationDays ? `${durationDays} ngày` : "Chưa cấu hình",
                    },
                    {
                      key: "salary",
                      label: "Mức lương thỏa thuận",
                      children: <Text strong style={{ color: "#16a34a" }}>{formatCurrency(getContractSalary(activeContract))}</Text>,
                    },
                    {
                      key: "work_location",
                      label: "Địa điểm làm việc",
                      children: activeContract.work_location || "Chưa cấu hình",
                    },
                    {
                      key: "working_hours",
                      label: "Thời gian làm việc",
                      children: activeContract.working_hours || "Chưa cấu hình",
                    },
                    {
                      key: "probation_terms",
                      label: "Điều khoản thử việc",
                      children: activeContract.probation_terms || "Không áp dụng/chưa cấu hình",
                    },
                    {
                      key: "insurance_terms",
                      label: "BHXH/BHYT/BHTN",
                      children: activeContract.insurance_terms || "Theo chính sách công ty/chưa cấu hình",
                    },
                    {
                      key: "termination_terms",
                      label: "Điều khoản chấm dứt",
                      children: activeContract.termination_terms || "Theo quy định công ty/chưa cấu hình",
                    },
                  ]}
                />
              </Space>
            ) : (
              <Empty description="Chưa có hợp đồng hiện tại" />
            )}
          </Card>
        </Col>
      </Row>

      <Card title="Lịch sử hợp đồng" variant="borderless" style={cardStyle}>
        <Table
          columns={columns}
          dataSource={contracts}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 6 }}
          locale={{ emptyText: <Empty description="Chưa có lịch sử hợp đồng" /> }}
        />
      </Card>
    </Space>
  );
};

export default EmployeeContractsPage;
