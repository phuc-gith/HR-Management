import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, DatePicker, InputNumber, Row, Col } from 'antd';
import dayjs from 'dayjs';

const PromotionFormModal = ({ open, onCancel, onSave, employees, loading }) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  // Tự động điền Chức vụ cũ và Lương cũ khi Admin chọn nhân viên (Nếu có)
  const handleEmployeeChange = (empId) => {
    const selectedEmp = employees.find(e => e.id === empId);
    if (selectedEmp) {
      form.setFieldsValue({
        old_position: selectedEmp.position || 'Chưa có',
        // Giả định lấy mức lương từ hợp đồng gần nhất hoặc để trống cho admin tự nhập
        old_salary: selectedEmp.contracts?.[0]?.basic_salary || 0
      });
    }
  };

  const handleSubmit = () => {
    form.validateFields()
      .then((values) => {
        const formattedValues = {
          ...values,
          promotion_date: values.promotion_date.format('YYYY-MM-DD'),
        };
        onSave(formattedValues);
      })
      .catch((err) => console.log('Validate Failed:', err));
  };

  return (
    <Modal
      open={open}
      title="Quyết định Thăng tiến / Điều chỉnh Lương"
      okText="Ban hành Quyết định"
      cancelText="Hủy bỏ"
      confirmLoading={loading}
      onCancel={onCancel}
      onOk={handleSubmit}
      width={600}
      destroyOnClose
    >
      <Form form={form} layout="vertical" name="promotion_form" style={{ marginTop: '20px' }}>
        <Form.Item name="employee_id" label="Chọn Nhân sự điều chỉnh" rules={[{ required: true, message: 'Vui lòng chọn nhân viên!' }]}>
          <Select placeholder="Chọn nhân viên" size="large" onChange={handleEmployeeChange}>
            {employees.map(emp => (
              <Select.Option key={emp.id} value={emp.id}>{emp.full_name} ({emp.position})</Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="old_position" label="Chức vụ hiện tại">
              <Input disabled size="large" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="new_position" label="Chức vụ mới (Bổ nhiệm)" rules={[{ required: true, message: 'Nhập chức vụ mới!' }]}>
              <Input placeholder="Ví dụ: Senior Developer, Tech Lead..." size="large" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="old_salary" label="Mức lương hiện tại (VND)">
              <InputNumber style={{ width: '100%' }} disabled size="large" formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="new_salary" label="Mức lương mới áp dụng" rules={[{ required: true, message: 'Nhập mức lương mới!' }]}>
              <InputNumber style={{ width: '100%' }} placeholder="Ví dụ: 25000000" size="large" formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="promotion_date" label="Ngày quyết định có hiệu lực" rules={[{ required: true, message: 'Chọn ngày hiệu lực!' }]}>
              <DatePicker style={{ width: '100%' }} size="large" format="DD/MM/YYYY" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="reason" label="Lý do điều chỉnh (Khen thưởng/Định kỳ)">
              <Input placeholder="Ví dụ: Đạt hiệu suất xuất sắc quý 1" size="large" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};

export default PromotionFormModal;