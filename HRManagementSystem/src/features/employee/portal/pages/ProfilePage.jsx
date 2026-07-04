import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Divider,
  Form,
  Input,
  Row,
  Select,
  Space,
  Spin,
  Typography,
  message,
} from "antd";
import {
  BankOutlined,
  IdcardOutlined,
  MailOutlined,
  PhoneOutlined,
  SaveOutlined,
  UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../../../../context/AuthContext";
import { supabase } from "../../../../services/supabaseClient";

const { Title } = Typography;

const cardStyle = {
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
};

const optionalDetailsTable = "employee_profile_details";

const ProfilePage = () => {
  const [form] = Form.useForm();
  const { user, profile, refreshProfile } = useAuth();
  const employeeId = profile?.id;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [detailsReady, setDetailsReady] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      if (!employeeId) return;
      setLoading(true);

      const initialValues = {
        full_name: profile?.full_name,
        email: profile?.email || user.email,
        department: profile?.department,
        position: profile?.position,
        role: profile?.role,
        base_salary: profile?.base_salary,
      };

      const { data, error } = await supabase
        .from(optionalDetailsTable)
        .select("*")
        .eq("employee_id", employeeId)
        .maybeSingle();

      if (error) {
        setDetailsReady(false);
        form.setFieldsValue(initialValues);
      } else {
        setDetailsReady(true);
        form.setFieldsValue({
          ...initialValues,
          phone: data?.phone,
          gender: data?.gender,
          address: data?.address,
          emergency_contact_name: data?.emergency_contact_name,
          emergency_contact_phone: data?.emergency_contact_phone,
          bank_name: data?.bank_name,
          bank_account_number: data?.bank_account_number,
          tax_code: data?.tax_code,
          bio: data?.bio,
          date_of_birth: data?.date_of_birth ? dayjs(data.date_of_birth) : null,
        });
      }

      setLoading(false);
    };

    loadProfile();
  }, [form, profile, user, employeeId]);

  const handleSave = async (values) => {
    if (!employeeId) {
      message.error("Không tìm thấy hồ sơ nhân viên trong bảng profiles.");
      return;
    }
    setSaving(true);

    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: values.full_name,
        })
        .eq("id", employeeId);

      if (profileError) throw profileError;

      if (detailsReady) {
        const detailPayload = {
          employee_id: employeeId,
          phone: values.phone || null,
          gender: values.gender || null,
          address: values.address || null,
          emergency_contact_name: values.emergency_contact_name || null,
          emergency_contact_phone: values.emergency_contact_phone || null,
          bank_name: values.bank_name || null,
          bank_account_number: values.bank_account_number || null,
          tax_code: values.tax_code || null,
          bio: values.bio || null,
          date_of_birth: values.date_of_birth
            ? values.date_of_birth.format("YYYY-MM-DD")
            : null,
          updated_at: new Date().toISOString(),
        };

        const { error: detailError } = await supabase
          .from(optionalDetailsTable)
          .upsert(detailPayload, { onConflict: "employee_id" });

        if (detailError) {
          setDetailsReady(false);
          message.warning(
            "Đã lưu họ tên vào profiles, nhưng bảng chi tiết employee_profile_details chưa sẵn sàng."
          );
        } else {
          message.success("Cập nhật hồ sơ cá nhân thành công!");
        }
      } else {
        message.success("Đã cập nhật họ tên trong bảng profiles.");
      }

      await refreshProfile();
    } catch (error) {
      message.error("Không thể cập nhật hồ sơ: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card variant="borderless" style={cardStyle}>
        <Spin />
      </Card>
    );
  }

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card variant="borderless" style={cardStyle}>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={3} style={{ margin: 0 }}>
              Hồ sơ cá nhân
            </Title>
            
          </Col>
          <Col>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={saving}
              onClick={() => form.submit()}
            >
              Lưu thay đổi
            </Button>
          </Col>
        </Row>
      </Card>

      {!detailsReady && (
        <Alert
          type="warning"
          showIcon
          message="Chưa có bảng thông tin chi tiết"
          description="Trang vẫn cập nhật được họ tên trong profiles. Để lưu số điện thoại, địa chỉ, ngân hàng và liên hệ khẩn cấp, hãy chạy file SQL employee_profile_details.sql trên Supabase."
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={8}>
          <Card
            title="Thông tin hệ thống"
            variant="borderless"
            style={{ ...cardStyle, height: "100%" }}
          >
            <Descriptions
              size="small"
              column={1}
              items={[
                {
                  key: "email",
                  label: "Email",
                  children: profile?.email || user?.email || "Chưa cập nhật",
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
                {
                  key: "role",
                  label: "Quyền",
                  children: profile?.role || "Employee",
                },
                {
                  key: "base_salary",
                  label: "Lương cơ bản",
                  children: profile?.base_salary
                    ? `${new Intl.NumberFormat("vi-VN").format(profile.base_salary)}đ`
                    : "Do Admin cấu hình",
                },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} xl={16}>
          <Card title="Cập nhật thông tin" variant="borderless" style={cardStyle}>
            <Form form={form} layout="vertical" onFinish={handleSave}>
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="full_name"
                    label="Họ và tên"
                    rules={[{ required: true, message: "Vui lòng nhập họ tên." }]}
                  >
                    <Input prefix={<UserOutlined />} placeholder="Nguyễn Văn A" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="email" label="Email hệ thống">
                    <Input prefix={<MailOutlined />} disabled />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="phone" label="Số điện thoại">
                    <Input prefix={<PhoneOutlined />} placeholder="090..." />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="date_of_birth" label="Ngày sinh">
                    <DatePicker style={{ width: "100%" }} format="DD/MM/YYYY" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="gender" label="Giới tính">
                    <Select
                      allowClear
                      placeholder="Chọn giới tính"
                      options={[
                        { value: "Nam", label: "Nam" },
                        { value: "Nữ", label: "Nữ" },
                        { value: "Khác", label: "Khác" },
                      ]}
                    />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item name="address" label="Địa chỉ liên hệ">
                    <Input.TextArea rows={2} placeholder="Số nhà, đường, phường/xã, tỉnh/thành" />
                  </Form.Item>
                </Col>
              </Row>

              <Divider orientation="left" plain>
                Liên hệ khẩn cấp
              </Divider>

              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="emergency_contact_name" label="Người liên hệ">
                    <Input prefix={<IdcardOutlined />} placeholder="Họ tên người liên hệ" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="emergency_contact_phone" label="SĐT liên hệ">
                    <Input prefix={<PhoneOutlined />} placeholder="090..." />
                  </Form.Item>
                </Col>
              </Row>

              <Divider orientation="left" plain>
                Tài chính cá nhân
              </Divider>

              <Row gutter={16}>
                <Col xs={24} md={8}>
                  <Form.Item name="bank_name" label="Ngân hàng">
                    <Input prefix={<BankOutlined />} placeholder="VCB, BIDV..." />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="bank_account_number" label="Số tài khoản">
                    <Input placeholder="Số tài khoản nhận lương" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="tax_code" label="Mã số thuế">
                    <Input placeholder="Mã số thuế cá nhân" />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item name="bio" label="Ghi chú cá nhân">
                    <Input.TextArea rows={2} placeholder="Thông tin thêm nếu cần" />
                  </Form.Item>
                </Col>
              </Row>
            </Form>
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

export default ProfilePage;
