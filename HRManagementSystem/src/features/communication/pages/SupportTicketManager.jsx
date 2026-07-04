import React, { useEffect, useState } from 'react';
import { Card, Table, Space, Button, Tag, message } from 'antd';
import { ToolOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { supabase } from '../../../services/supabaseClient';

const statusConfig = {
  Open: { color: 'orange', text: 'Mới gửi' },
  Processing: { color: 'blue', text: 'Đang xử lý' },
  Resolved: { color: 'green', text: 'Đã xử lý' },
  Closed: { color: 'default', text: 'Đã đóng' },
};

const priorityConfig = {
  Low: { color: 'default', text: 'Thấp' },
  Medium: { color: 'blue', text: 'Trung bình' },
  High: { color: 'orange', text: 'Cao' },
  Urgent: { color: 'red', text: 'Khẩn cấp' },
};

const SupportTicketManager = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select('id, employee_id, title, description, priority, status, created_at, profiles:employee_id(full_name, department)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTickets(data || []);
    } catch (error) {
      message.error('Lỗi tải ticket hỗ trợ: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();

    const channel = supabase
      .channel('admin-support-tickets')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, () => fetchTickets())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleUpdateStatus = async (id, status) => {
    try {
      const { error } = await supabase.from('tickets').update({ status }).eq('id', id);
      if (error) throw error;
      message.success('Đã cập nhật trạng thái ticket.');
      fetchTickets();
    } catch (error) {
      message.error('Không thể cập nhật ticket: ' + error.message);
    }
  };

  const columns = [
    { title: 'Tiêu đề', dataIndex: 'title', key: 'title', render: (value) => <strong>{value}</strong> },
    { title: 'Nhân viên', key: 'employee', render: (_, record) => record.profiles?.full_name || 'Chưa có tên' },
    { title: 'Phòng ban', key: 'department', render: (_, record) => record.profiles?.department || 'Chưa cập nhật' },
    { title: 'Mô tả', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: 'Ưu tiên',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority) => {
        const config = priorityConfig[priority] || priorityConfig.Medium;
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const config = statusConfig[status] || statusConfig.Open;
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    { title: 'Ngày gửi', dataIndex: 'created_at', key: 'created_at', render: (value) => (value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '--') },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        <Space>
          {record.status === 'Open' && <Button size="small" type="primary" onClick={() => handleUpdateStatus(record.id, 'Processing')}>Nhận xử lý</Button>}
          {record.status === 'Processing' && <Button size="small" type="primary" onClick={() => handleUpdateStatus(record.id, 'Resolved')}>Hoàn tất</Button>}
          {record.status !== 'Closed' && <Button size="small" onClick={() => handleUpdateStatus(record.id, 'Closed')}>Đóng</Button>}
        </Space>
      ),
    },
  ];

  return (
    <Card
      variant="borderless"
      style={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}
      title={<span><ToolOutlined /> Trung tâm tiếp nhận sự cố kỹ thuật (AD-HRM10)</span>}
    >
      <Table columns={columns} dataSource={tickets} rowKey="id" loading={loading} pagination={{ pageSize: 6 }} />
    </Card>
  );
};

export default SupportTicketManager;
