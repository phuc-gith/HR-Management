import React, { useEffect, useState } from 'react';
import { Card, Table, Button, Form, Input, Space, message } from 'antd';
import { NotificationOutlined, SendOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import dayjs from 'dayjs';

const AnnouncementManager = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setAnnouncements(data || []);
    } catch (err) { message.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const load = async () => { await fetchAnnouncements(); };
    load();

    const channel = supabase
      .channel('admin-announcements')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'announcements' },
        () => fetchAnnouncements()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handlePublish = async (values) => {
    try {
      const { error } = await supabase.from('announcements').insert([values]);
      if (error) throw error;
      message.success('Đã phát hành thông báo đẩy toàn công ty!');
      form.resetFields();
      fetchAnnouncements();
    } catch (err) { message.error(err.message); }
  };

  const columns = [
    { title: 'Ngày đăng', dataIndex: 'created_at', key: 'date', width: 180, render: (t) => dayjs(t).format('DD/MM/YYYY HH:mm') },
    { title: 'Tiêu đề thông báo', dataIndex: 'title', key: 'title', render: (t) => <strong>{t}</strong> },
    { title: 'Nội dung vắn tắt', dataIndex: 'content', key: 'content', ellipsis: true },
    { title: 'Người ban hành', dataIndex: 'created_by', key: 'author' },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card bordered={false} style={{ borderRadius: '12px' }} title={<span><NotificationOutlined /> Soạn thảo & Gửi thông báo nội bộ (AD-HRM09)</span>}>
        <Form form={form} layout="vertical" onFinish={handlePublish}>
          <Form.Item name="title" label="Tiêu đề thông báo đẩy" rules={[{ required: true, message: 'Nhập tiêu đề!' }]}>
            <Input placeholder="Ví dụ: Thông báo nghỉ lễ Quốc khánh 2/9" size="large" />
          </Form.Item>
          <Form.Item name="content" label="Nội dung văn bản chi tiết" rules={[{ required: true, message: 'Nhập nội dung!' }]}>
            <Input.TextArea placeholder="Nhập nội dung thông báo gửi đến toàn thể nhân viên..." rows={4} />
          </Form.Item>
          <Button type="primary" htmlType="submit" icon={<SendOutlined />} style={{ height: '40px', borderRadius: '8px' }}>Phát hành ngay</Button>
        </Form>
      </Card>
      <Card bordered={false} style={{ borderRadius: '12px' }} title="Lịch sử bản tin đã phát hành">
        <Table columns={columns} dataSource={announcements} rowKey="id" loading={loading} bordered={false} pagination={{ pageSize: 3 }} />
      </Card>
    </Space>
  );
};

export default AnnouncementManager;
