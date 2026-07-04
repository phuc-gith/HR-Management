import React, { useEffect, useState } from 'react';
import { Table, Card, Space, Button, Input, InputNumber, Row, Col, Form, Select, message, Popconfirm, Tag } from 'antd';
import { GiftOutlined, PlusOutlined, DeleteOutlined, UserAddOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';

const BenefitsManager = () => {
  const [benefits, setBenefits] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [empBenefits, setEmpBenefits] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [benefitForm] = Form.useForm();
  const [assignForm] = Form.useForm();

  // Tải toàn bộ dữ liệu liên quan đến cấu phần phúc lợi
  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: bData } = await supabase.from('benefits').select('*');
      setBenefits(bData || []);

      const { data: eData } = await supabase.from('profiles').select('id, full_name, email, department');
      setEmployees(eData || []);

      const { data: ebData, error } = await supabase
        .from('employee_benefits')
        .select(`
          id,
          employee_id,
          benefit_id,
          profiles:employee_id (full_name, department),
          benefits:benefit_id (title, amount)
        `);
      if (error) throw error;
      setEmpBenefits(ebData || []);
    } catch (err) {
      message.error('Lỗi tải dữ liệu phúc lợi: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => { await fetchData(); };
    loadData();

    const channel = supabase
      .channel('admin-employee-benefits')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'employee_benefits' },
        () => fetchData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // 1. Thêm mới một gói phúc lợi vào danh mục tổng công ty
  const handleCreateBenefit = async (values) => {
    try {
      const { error } = await supabase.from('benefits').insert([values]);
      if (error) throw error;
      message.success('Tạo mới gói chính sách phúc lợi thành công!');
      benefitForm.resetFields();
      fetchData();
    } catch (err) { message.error(err.message); }
  };

  // 2. Gán gói phúc lợi cho một nhân viên cụ thể
  const handleAssignBenefit = async (values) => {
    try {
      const { error } = await supabase.from('employee_benefits').insert([values]);
      if (error) throw error;
      message.success('Đã áp dụng phúc lợi cho nhân sự thành công!');
      assignForm.resetFields();
      fetchData();
    } catch {
      message.error('Nhân sự này đã được gán gói phúc lợi này trước đó!');
    }
  };

  // 3. Hủy bỏ phúc lợi của nhân viên
  const handleRemoveEmployeeBenefit = async (id) => {
    try {
      const { error } = await supabase.from('employee_benefits').delete().eq('id', id);
      if (error) throw error;
      message.success('Đã gỡ bỏ chế độ đãi ngộ khỏi nhân sự!');
      fetchData();
    } catch (err) { message.error(err.message); }
  };

  const benefitColumns = [
    { title: 'Tên chính sách', dataIndex: 'title', key: 'title', render: (text) => <strong>{text}</strong> },
    { title: 'Số tiền định mức', dataIndex: 'amount', key: 'amount', render: (val) => <span style={{ color: '#10b981', fontWeight: 600 }}>+{new Intl.NumberFormat('vi-VN').format(val)}đ</span> },
    { title: 'Mô tả', dataIndex: 'description', key: 'description', render: (text) => <span style={{ fontSize: '13px', color: '#64748b' }}>{text || 'Không có'}</span> },
  ];

  const empBenefitColumns = [
    { title: 'Nhân sự hưởng chế độ', key: 'emp_name', render: (_, r) => <strong>{r.profiles?.full_name}</strong> },
    { title: 'Phòng ban', key: 'emp_dept', render: (_, r) => <Tag color="blue">{r.profiles?.department}</Tag> },
    { title: 'Phúc lợi áp dụng', key: 'b_title', render: (_, r) => <Tag color="purple">{r.benefits?.title}</Tag> },
    { title: 'Giá trị cộng thêm', key: 'b_amount', render: (_, r) => <span style={{ fontWeight: 600, color: '#2563eb' }}>{new Intl.NumberFormat('vi-VN').format(r.benefits?.amount || 0)}đ</span> },
    {
      title: 'Hành động',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        <Popconfirm title="Xác nhận gỡ bỏ" description="Dừng áp dụng gói đãi ngộ này cho nhân sự?" onConfirm={() => handleRemoveEmployeeBenefit(record.id)} okButtonProps={{ danger: true }}>
          <Button type="text" danger icon={<DeleteOutlined />} size="small">Gỡ bỏ</Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {/* KHU VỰC CẤU HÌNH CÁC CHÍNH SÁCH PHÚC LỢI GỐC */}
      <Row gutter={24}>
        <Col span={10}>
          <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 10px rgba(0,0,0,0.02)' }} title={<span><PlusOutlined /> Thiết lập gói đãi ngộ mới</span>}>
            <Form form={benefitForm} layout="vertical" onFinish={handleCreateBenefit}>
              <Form.Item name="title" label="Tên gói đãi ngộ / Trợ cấp" rules={[{ required: true, message: 'Nhập tên phúc lợi!' }]}>
                <Input placeholder="Ví dụ: Trợ cấp xăng xe & điện thoại" size="large" />
              </Form.Item>
              <Form.Item name="amount" label="Số tiền định mức bổ sung (VND)" rules={[{ required: true, message: 'Nhập số tiền!' }]}>
                <InputNumber style={{ width: '100%' }} placeholder="Ví dụ: 300000" size="large" formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} />
              </Form.Item>
              <Form.Item name="description" label="Ghi chú điều kiện áp dụng">
                <Input.TextArea placeholder="Nhập mô tả quy định..." rows={2} />
              </Form.Item>
              <Button type="primary" htmlType="submit" style={{ width: '100%', height: '40px', borderRadius: '8px' }}>Khởi tạo chính sách</Button>
            </Form>
          </Card>
        </Col>
        <Col span={14}>
          <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 10px rgba(0,0,0,0.02)', height: '100%' }} title={<span><GiftOutlined /> Danh mục các gói phúc lợi toàn công ty</span>}>
            <Table columns={benefitColumns} dataSource={benefits} rowKey="id" loading={loading} pagination={{ pageSize: 3 }} bordered={false} />
          </Card>
        </Col>
      </Row>

      {/* KHU VỰC PHÂN PHỐI VÀ QUẢN LÝ PHÚC LỢI CHO TỪNG NHÂN SỰ */}
      <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }} title={<span><UserAddOutlined /> Danh sách điều phối & Điều kiện hưởng Đãi ngộ (AD-HRM07)</span>}>
        <div style={{ marginBottom: 24, padding: '16px', background: '#f8fafc', borderRadius: '8px' }}>
          <Form form={assignForm} layout="inline" onFinish={handleAssignBenefit}>
            <Form.Item name="employee_id" style={{ width: 300 }} rules={[{ required: true, message: 'Chọn nhân sự!' }]}>
              <Select placeholder="Lựa chọn nhân viên hưởng chế độ" size="large">
                {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.full_name} ({e.department})</Select.Option>)}
              </Select>
            </Form.Item>
            <Form.Item name="benefit_id" style={{ width: 280 }} rules={[{ required: true, message: 'Chọn gói phúc lợi!' }]}>
              <Select placeholder="Chọn gói phúc lợi muốn áp dụng" size="large">
                {benefits.map(b => <Select.Option key={b.id} value={b.id}>{b.title} (+{new Intl.NumberFormat('vi-VN').format(b.amount)}đ)</Select.Option>)}
              </Select>
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" size="large" style={{ borderRadius: '8px' }}>Áp dụng chế độ</Button>
            </Form.Item>
          </Form>
        </div>

        <Table columns={empBenefitColumns} dataSource={empBenefits} rowKey="id" loading={loading} pagination={{ pageSize: 5 }} bordered={false} />
      </Card>
    </Space>
  );
};

export default BenefitsManager;
