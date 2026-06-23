import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, DatePicker, InputNumber, Row, Col } from 'antd';
import dayjs from 'dayjs';

const ContractFormModal = ({ open, onCancel, onSave, editingContract, employees, loading }) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (open) {
      if (editingContract) {
        form.setFieldsValue({
          ...editingContract,
          dates: [
            editingContract.start_date ? dayjs(editingContract.start_date) : null,
            editingContract.end_date ? dayjs(editingContract.end_date) : null,
          ],
        });
      } else {
        form.resetFields();
      }
    }
  }, [editingContract, open, form]);

  const handleSubmit = () => {
    form.validateFields()
      .then((values) => {
        // Biến đổi cụm DatePicker Range thành start_date và end_date tách biệt để lưu vào DB
        const [start, end] = values.dates || [];
        const formattedValues = {
          ...values,
          start_date: start ? start.format('YYYY-MM-DD') : null,
          end_date: end ? end.format('YYYY-MM-DD') : null,
        };
        delete formattedValues.dates; // Xóa trường tạm của UI đi
        onSave(formattedValues);
      })
      .catch((err) => console.log('Validate Failed:', err));
  };

  return (
    <Modal
      open={open}
      title={editingContract ? "Cập nhật Hợp đồng lao động" : "Ký kết Hợp đồng mới"}
      okText={editingContract ? "Cập nhật" : "Ký kết"}
      cancelText="Hủy bỏ"
      confirmLoading={loading}
      onCancel={onCancel}
      onOk={handleSubmit}
      width={650}
      destroyOnClose
    >
      <Form form={form} layout="vertical" name="contract_form" style={{ marginTop: '20px' }}>
        <Row gút={[16, 16]}>
          <Col span={12}>
            <Form.Item
              name="employee_id"
              label="Chọn Nhân viên"
              rules={[{ required: true, message: 'Vui lòng chọn nhân sự!' }]}
            >
              <Select placeholder="Chọn nhân sự ký HĐ" size="large" disabled={!!editingContract}>
                {employees.map(emp => (
                  <Select.Option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.email})
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="contract_number"
              label="Số Hợp đồng"
              rules={[{ required: true, message: 'Vui lòng nhập số hợp đồng!' }]}
            >
              <Input placeholder="Ví dụ: HĐLD-2026/001" size="large" />
            </Form.Item>
          </Col>
        </Row>

        <Row gút={[16, 16]}>
          <Col span={12}>
            <Form.Item
              name="contract_type"
              label="Loại Hợp đồng"
              rules={[{ required: true, message: 'Vui lòng chọn loại HĐ!' }]}
            >
              <Select placeholder="Chọn loại hình" size="large">
                <Select.Option value="Thử việc">Hợp đồng Thử việc</Select.Option>
                <Select.Option value="Xác định thời hạn">Hợp đồng Xác định thời hạn (1-3 năm)</Select.Option>
                <Select.Option value="Vô thời hạn">Hợp đồng Vô thời hạn</Select.Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="basic_salary"
              label="Mức lương cơ bản (VND)"
              rules={[{ required: true, message: 'Vui lòng nhập lương cơ bản!' }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                placeholder="Ví dụ: 15000000"
                size="large"
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="dates"
          label="Thời hạn hợp đồng (Ngày bắt đầu - Ngày kết thúc)"
          rules={[{ required: true, message: 'Vui lòng chọn khoảng thời gian hiệu lực!' }]}
        >
          <DatePicker.RangePicker style={{ width: '100%' }} size="large" format="DD/MM/YYYY" placeholder={['Ngày bắt đầu', 'Ngày kết thúc']} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ContractFormModal;