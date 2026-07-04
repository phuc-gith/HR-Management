import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Form, Input, Select, Tag, Typography, message } from 'antd';
import { PlusOutlined, UserOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';

const { Title } = Typography;

const RecruitmentManager = () => {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const fetchCandidates = async () => {
    setLoading(true);
    try {
      // Gọi trực tiếp dữ liệu từ bảng candidates trong database về
      const { data, error } = await supabase
        .from('candidates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCandidates(data || []);
    } catch (err) {
      message.error('Lỗi tải danh sách ứng viên: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidates();

    const channel = supabase
      .channel('admin-candidates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'candidates' },
        () => fetchCandidates()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleCreateCandidate = async (values) => {
    try {
      // Đảm bảo dữ liệu trích xuất từ form đầy đủ, khớp 100% với database
      const { error } = await supabase
        .from('candidates')
        .insert([
          {
            full_name: values.full_name,
            email: values.email,
            phone: values.phone,
            position_applied: values.position_applied, // Giá trị lấy từ ô Select, không lo bị null
            status: values.status || 'Applied'
          }
        ]);

      if (error) throw error;

      message.success('Thêm hồ sơ ứng viên mới thành công!');
      setIsModalOpen(false);
      form.resetFields();
      fetchCandidates();
    } catch (err) {
      message.error('Lỗi tạo hồ sơ: ' + err.message);
    }
  };

  const columns = [
    { title: 'Họ và Tên', dataIndex: 'full_name', key: 'full_name', render: (text) => <b>{text}</b> },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Số điện thoại', dataIndex: 'phone', key: 'phone' },
    { title: 'Vị trí ứng tuyển', dataIndex: 'position_applied', key: 'position_applied', render: (text) => <Tag color="blue">{text}</Tag> },
    {
      title: 'Nguồn hồ sơ',
      key: 'candidate_type',
      render: (_, record) => (
        <Tag color={record.candidate_type === 'Internal' ? 'purple' : 'default'}>
          {record.candidate_type === 'Internal' ? 'Ứng tuyển nội bộ' : 'Tuyển ngoài'}
        </Tag>
      )
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color = 'gold';
        if (status === 'Interviewed') color = 'purple';
        if (status === 'Hired') color = 'green';
        if (status === 'Rejected') color = 'red';
        return <Tag color={color}>{status}</Tag>;
      }
    }
  ];

  return (
    <Card 
      variant="borderless" 
      style={{ borderRadius: '12px' }}
      title={<Title level={4} style={{ margin: 0 }}>🎯 Quy trình Quản lý Tuyển dụng (AD-HRM14)</Title>}
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>Thêm ứng viên</Button>}
    >
      <Table columns={columns} dataSource={candidates} rowKey="id" loading={loading} pagination={{ pageSize: 8 }} />

      <Modal title="Thêm hồ sơ ứng viên mới" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={handleCreateCandidate} initialValues={{ status: 'Applied' }}>
          <Form.Item name="full_name" label="Họ và Tên" rules={[{ required: true, message: 'Vui lòng điền họ tên!' }]}>
            <Input prefix={<UserOutlined />} placeholder="Nguyễn Văn A" />
          </Form.Item>
          
          <Form.Item name="email" label="Thư điện tử (Email)" rules={[{ required: true, type: 'email', message: 'Vui lòng nhập đúng định dạng Email!' }]}>
            <Input placeholder="example@gmail.com" />
          </Form.Item>

          <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true, message: 'Vui lòng nhập số điện thoại liên hệ!' }]}>
            <Input placeholder="09xxxxxxxx" />
          </Form.Item>

          <Form.Item name="position_applied" label="Vị trí ứng tuyển" rules={[{ required: true, message: 'Mục này bắt buộc, không được để trống!' }]}>
            <Select placeholder="-- Lựa chọn vị trí tuyển dụng --">
              <Select.Option value="Lập trình viên ReactJS">Lập trình viên ReactJS</Select.Option>
              <Select.Option value="Kỹ sư An ninh mạng">Kỹ sư An ninh mạng</Select.Option>
              <Select.Option value="Chuyên viên Tuyển dụng">Chuyên viên Tuyển dụng</Select.Option>
              <Select.Option value="Thực tập sinh HR">Thực tập sinh HR</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="status" label="Trạng thái ban đầu">
            <Select>
              <Select.Option value="Applied">Nộp hồ sơ (Applied)</Select.Option>
              <Select.Option value="Interviewed">Đang phỏng vấn (Interviewed)</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default RecruitmentManager;
