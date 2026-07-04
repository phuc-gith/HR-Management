import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Form, Input, Select, Space, Typography, message, Popconfirm, InputNumber } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons';
import { supabase } from '../../../../services/supabaseClient';

const { Title } = Typography;

const EmployeeList = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [form] = Form.useForm();

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, department, position, role, status, base_salary')
        .order('full_name', { ascending: true });

      if (error) throw error;
      setEmployees(data || []);
    } catch (err) {
      message.error('Lỗi tải danh sách nhân sự: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadInitialData = async () => { await fetchEmployees(); };
    loadInitialData();
  }, []);

  const handleOpenModal = (record = null) => {
    setEditingEmp(record);
    if (record) {
      form.setFieldsValue(record);
    } else {
      form.resetFields();
    }
    setIsModalOpen(true);
  };
  const handleSaveEmployee = async (values) => {
    try {
      if (editingEmp) {
        const { error } = await supabase
          .from('profiles')
          .update({
            full_name: values.full_name,
            email: values.email,
            department: values.department,
            position: values.position,
            role: values.role,
            base_salary: values.base_salary || 0
          })
          .eq('id', editingEmp.id);

        if (error) throw error;
        message.success('Cập nhật thông tin nhân sự thành công!');
      } else {
        const { error } = await supabase
          .from('profiles')
          .insert([
            {
              full_name: values.full_name,
              email: values.email,
              department: values.department,
              position: values.position,
              role: values.role || 'Employee',
              base_salary: values.base_salary || 0
            }
          ]);

        if (error) throw error;
        message.success('Thêm nhân sự mới vào hệ thống thành công!');
      }

      setIsModalOpen(false);
      fetchEmployees();
    } catch (err) {
      message.error('Lỗi xử lý hồ sơ: ' + err.message);
    }
  };
  const handleDeleteEmployee = async (id) => {
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
      message.success('Đã xóa hồ sơ nhân sự khỏi hệ thống.');
      fetchEmployees();
    } catch (err) {
      message.error('Lỗi khi xóa: ' + err.message);
    }
  };
  const columns = [
    { title: 'Họ và Tên', dataIndex: 'full_name', key: 'full_name', render: (text) => <b>{text}</b> },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Phòng ban', dataIndex: 'department', key: 'department' },
    { title: 'Chức vụ', dataIndex: 'position', key: 'position' },
    {
      title: 'Lương cơ bản',
      dataIndex: 'base_salary',
      key: 'base_salary',
      render: (value) => `${new Intl.NumberFormat('vi-VN').format(value || 0)}đ`,
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button type="text" icon={<EditOutlined style={{ color: '#1d4ed8' }} />} onClick={() => handleOpenModal(record)}>Sửa</Button>
          <Popconfirm title="Bạn có chắc chắn muốn xóa nhân sự này?" onConfirm={() => handleDeleteEmployee(record.id)} okText="Xóa" cancelText="Hủy">
            <Button type="text" danger icon={<DeleteOutlined />}>Xóa</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card 
      variant="borderless" 
      style={{ borderRadius: '12px' }}
      title={<Title level={4} style={{ margin: 0 }}>🗂️ Quản lý Hồ sơ Nhân sự Toàn công ty (AD-HRM01)</Title>}
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal(null)}>Thêm nhân viên</Button>}
    >
      <Table columns={columns} dataSource={employees} rowKey="id" loading={loading} pagination={{ pageSize: 6 }} />
      <Modal 
        title={editingEmp ? "Cập nhật hồ sơ nhân sự" : "Thêm nhân sự mới"} 
        open={isModalOpen} 
        onCancel={() => setIsModalOpen(false)} 
        onOk={() => form.submit()} 
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSaveEmployee}>
          <Form.Item name="full_name" label="Họ và Tên" rules={[{ required: true, message: 'Không được để trống!' }]}>
            <Input prefix={<UserOutlined />} placeholder="Nguyễn Văn A" />
          </Form.Item>
          
          <Form.Item name="email" label="Email hệ thống" rules={[{ required: true, type: 'email', message: 'Vui lòng điền đúng định dạng Email!' }]}>
            <Input placeholder="name@company.com" />
          </Form.Item>

          <Form.Item name="department" label="Phòng ban" rules={[{ required: true, message: 'Vui lòng chọn phòng ban!' }]}>
            <Select placeholder="-- Chọn phòng ban --">
              <Select.Option value="Phòng Công nghệ">Phòng Công nghệ</Select.Option>
              <Select.Option value="Phòng Nhân sự">Phòng Nhân sự</Select.Option>
              <Select.Option value="Phòng Kinh doanh">Phòng Kinh doanh</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="position" label="Chức vụ" rules={[{ required: true, message: 'Vui lòng điền chức vụ!' }]}>
            <Input placeholder="Ví dụ: Senior Developer, HR Specialist..." />
          </Form.Item>

          <Form.Item name="base_salary" label="Lương cơ bản (VNĐ)">
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(value) => value?.replace(/\$\s?|(,*)/g, '')}
              placeholder="12000000"
            />
          </Form.Item>

          <Form.Item name="role" label="Quyền hạn hệ thống" initialValue="Employee">
            <Select>
              <Select.Option value="Employee">Nhân viên thông thường (Employee)</Select.Option>
              <Select.Option value="Admin">Ban Quản Trị (Admin)</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default EmployeeList;
