import React, { useEffect } from 'react';
import { Modal, Form, Input, Select } from 'antd';

const EmployeeFormModal = ({ open, onCancel, onSave, editingEmployee, loading }) => {
  // Hook useForm bắt buộc đặt ở đầu component để tránh lỗi scope
  const [form] = Form.useForm();

  // Đồng bộ hóa dữ liệu khi mở modal hoặc khi chọn chế độ Sửa
  useEffect(() => {
    if (open) {
      if (editingEmployee) {
        form.setFieldsValue(editingEmployee);
      } else {
        form.resetFields();
      }
    }
  }, [editingEmployee, open, form]);

  // Kích hoạt kiểm tra dữ liệu trước khi gửi lên file cha
  const handleSubmit = () => {
    form.validateFields()
      .then((values) => {
        onSave(values);
      })
      .catch((info) => {
        console.log('Xác thực form thất bại:', info);
      });
  };

  return (
    <Modal
      open={open}
      title={editingEmployee ? "Cập nhật thông tin nhân viên" : "Thêm nhân viên mới nội bộ"}
      okText={editingEmployee ? "Cập nhật" : "Thêm mới"}
      cancelText="Hủy bỏ"
      confirmLoading={loading}
      onCancel={onCancel}
      onOk={handleSubmit}
      destroyOnClose
    >
      <Form form={form} layout="vertical" name="employee_form">
        <Form.Item
          name="full_name"
          label="Họ và tên"
          rules={[{ required: true, message: 'Vui lòng nhập họ tên nhân viên!' }]}
        >
          <Input placeholder="Nguyễn Văn A" size="large" />
        </Form.Item>

        <Form.Item
          name="email"
          label="Email công ty"
          rules={[
            { required: true, message: 'Vui lòng nhập Email!' },
            { type: 'email', message: 'Email không đúng định dạng!' }
          ]}
        >
          <Input placeholder="vanya@company.com" size="large" disabled={!!editingEmployee} />
        </Form.Item>

        <Form.Item
          name="department"
          label="Phòng ban"
          rules={[{ required: true, message: 'Vui lòng chọn phòng ban!' }]}
        >
          <Select placeholder="Chọn phòng ban" size="large">
            <Select.Option value="Tech">Phòng Công nghệ (Tech)</Select.Option>
            <Select.Option value="HR">Phòng Nhân sự (HR)</Select.Option>
            <Select.Option value="Sales">Phòng Kinh doanh (Sales)</Select.Option>
            <Select.Option value="Marketing">Phòng Truyền thông (Marketing)</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="position"
          label="Chức vụ"
          rules={[{ required: true, message: 'Vui lòng nhập chức vụ!' }]}
        >
          <Input placeholder="Ví dụ: Junior Developer, HR Specialist..." size="large" />
        </Form.Item>

        <Form.Item
          name="role"
          label="Quyền hệ thống"
          rules={[{ required: true, message: 'Vui lòng chọn quyền mạng nội bộ!' }]}
        >
          <Select placeholder="Chọn quyền hạn" size="large">
            <Select.Option value="Employee">Employee (Nhân viên)</Select.Option>
            <Select.Option value="Admin">Admin (Quản trị viên)</Select.Option>
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default EmployeeFormModal;