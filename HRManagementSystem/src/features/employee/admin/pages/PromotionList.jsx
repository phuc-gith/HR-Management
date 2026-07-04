import React, { useEffect, useState } from 'react';
import { Card, Table, Button, Modal, Form, Input, Select, Typography, message, InputNumber, Space, Tag } from 'antd';
import { ArrowUpOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { supabase } from '../../../../services/supabaseClient';

const { Title } = Typography;

const PromotionManager = () => {
  const [employees, setEmployees] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [{ data: empData, error: empError }, { data: promotionData, error: promotionError }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, position, department, base_salary').order('full_name', { ascending: true }),
        supabase
          .from('promotions')
          .select('id, employee_id, promotion_date, old_position, new_position, old_salary, new_salary, reason, created_at, profiles:employee_id(full_name)')
          .order('created_at', { ascending: false }),
      ]);

      if (empError) throw empError;
      if (promotionError) throw promotionError;
      setEmployees(empData || []);
      setPromotions(promotionData || []);
    } catch (err) {
      message.error('Lỗi tải dữ liệu thăng tiến: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenModal = () => {
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleApprovePromotion = async (values) => {
    const selectedEmp = employees.find((item) => item.id === values.employee_id);
    if (!selectedEmp) {
      message.error('Vui lòng chọn nhân sự hợp lệ.');
      return;
    }

    try {
      const promotionPayload = {
        employee_id: values.employee_id,
        promotion_date: dayjs().format('YYYY-MM-DD'),
        old_position: selectedEmp.position || null,
        new_position: values.new_position,
        old_salary: selectedEmp.base_salary || 0,
        new_salary: values.new_salary || 0,
        reason: values.reason || null,
      };

      const { error: promotionError } = await supabase.from('promotions').insert([promotionPayload]);
      if (promotionError) throw promotionError;

      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          position: values.new_position,
          base_salary: values.new_salary || 0,
        })
        .eq('id', values.employee_id);
      if (profileError) throw profileError;

      message.success('Đã tạo quyết định bổ nhiệm và cập nhật hồ sơ nhân sự.');
      setIsModalOpen(false);
      form.resetFields();
      fetchData();
    } catch (err) {
      message.error('Lỗi thăng chức: ' + err.message);
    }
  };

  const handleEmployeeChange = (empId) => {
    const selectedEmp = employees.find((item) => item.id === empId);
    if (selectedEmp) {
      form.setFieldsValue({
        old_position: selectedEmp.position || 'Chưa cấu hình',
        old_salary: selectedEmp.base_salary || 0,
        new_salary: selectedEmp.base_salary || 0,
      });
    }
  };

  const employeeColumns = [
    { title: 'Nhân sự', dataIndex: 'full_name', key: 'full_name', render: (text) => <b>{text}</b> },
    { title: 'Phòng ban', dataIndex: 'department', key: 'department', render: (value) => value || 'Chưa cập nhật' },
    { title: 'Chức vụ hiện tại', dataIndex: 'position', key: 'position', render: (value) => <Tag color="blue">{value || 'Chưa cấu hình'}</Tag> },
    {
      title: 'Lương hiện tại',
      dataIndex: 'base_salary',
      key: 'base_salary',
      render: (value) => `${new Intl.NumberFormat('vi-VN').format(value || 0)}đ`,
    },
  ];

  const promotionColumns = [
    { title: 'Nhân sự', key: 'employee', render: (_, record) => <b>{record.profiles?.full_name || 'Chưa có tên'}</b> },
    { title: 'Chức vụ cũ', dataIndex: 'old_position', key: 'old_position', render: (value) => value || '--' },
    { title: 'Chức vụ mới', dataIndex: 'new_position', key: 'new_position', render: (value) => <Tag color="green">{value}</Tag> },
    {
      title: 'Lương mới',
      dataIndex: 'new_salary',
      key: 'new_salary',
      render: (value) => `${new Intl.NumberFormat('vi-VN').format(value || 0)}đ`,
    },
    { title: 'Ngày quyết định', dataIndex: 'promotion_date', key: 'promotion_date', render: (value) => (value ? dayjs(value).format('DD/MM/YYYY') : '--') },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        variant="borderless"
        style={{ borderRadius: '12px' }}
        title={<Title level={4} style={{ margin: 0 }}>Lộ trình thăng tiến & Quyết định bổ nhiệm (AD-HRM15)</Title>}
        extra={<Button type="primary" icon={<ArrowUpOutlined />} onClick={handleOpenModal}>Tạo quyết định bổ nhiệm</Button>}
      >
        <Table columns={employeeColumns} dataSource={employees} rowKey="id" loading={loading} pagination={{ pageSize: 6 }} />
      </Card>

      <Card variant="borderless" style={{ borderRadius: '12px' }} title="Lịch sử bổ nhiệm">
        <Table columns={promotionColumns} dataSource={promotions} rowKey="id" loading={loading} pagination={{ pageSize: 6 }} />
      </Card>

      <Modal title="Ban hành Quyết định bổ nhiệm mới" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={handleApprovePromotion}>
          <Form.Item name="employee_id" label="Nhân sự nhận quyết định" rules={[{ required: true, message: 'Vui lòng chọn nhân sự.' }]}>
            <Select placeholder="Chọn nhân viên" onChange={handleEmployeeChange}>
              {employees.map((employee) => (
                <Select.Option key={employee.id} value={employee.id}>{employee.full_name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="old_position" label="Chức vụ hiện tại">
            <Input disabled />
          </Form.Item>
          <Form.Item name="old_salary" label="Lương hiện tại">
            <InputNumber disabled style={{ width: '100%' }} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
          </Form.Item>
          <Form.Item name="new_position" label="Chức vụ mới bổ nhiệm" rules={[{ required: true, message: 'Vui lòng nhập chức vụ mới.' }]}>
            <Input placeholder="Ví dụ: Tech Lead, Trưởng phòng Kinh doanh..." />
          </Form.Item>
          <Form.Item name="new_salary" label="Mức lương mới sau bổ nhiệm (VNĐ)" rules={[{ required: true, message: 'Vui lòng nhập mức lương mới.' }]}>
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(value) => value?.replace(/\$\s?|(,*)/g, '')}
            />
          </Form.Item>
          <Form.Item name="reason" label="Lý do bổ nhiệm">
            <Input.TextArea rows={3} placeholder="Ghi chú ngắn về quyết định bổ nhiệm" />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
};

export default PromotionManager;
