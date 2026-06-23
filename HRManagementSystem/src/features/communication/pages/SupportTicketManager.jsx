import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Space, Button, message } from 'antd';
import { ToolOutlined, CheckOutlined, LoadingOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';

const SupportTicketManager = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select('*, profiles:employee_id(full_name, department)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setTickets(data || []);
    } catch (err) { message.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const load = async () => { await fetchTickets(); };
    load();
  }, []);

  const handleUpdateStatus = async (id, nextStatus) => {
    try {
      const { error } = await supabase.from('tickets').update({ status: nextStatus }).eq('id', id);
      if (error) throw error;
      message.success('Cập nhật tiến độ xử lý Ticket sự cố thành công!');
      fetchTickets();
    } catch (err) { message.error(err.message); }
  };

  const columns = [
    { title: 'Nhân sự báo lỗi', key: 'emp', render: (_, r) => <div><strong>{r.profiles?.full_name}</strong><br/><span style={{ fontSize: '11px', color: '#64748b' }}>{r.profiles?.department}</span></div> },
    { title: 'Sự cố cần hỗ trợ', dataIndex: 'title', key: 'title', render: (t) => <strong>{t}</strong> },
    { title: 'Mô tả chi tiết', dataIndex: 'description', key: 'desc', width: 300 },
    { title: 'Mức độ', dataIndex: 'priority', key: 'priority', render: (p) => <Tag color={p === 'High' ? 'red' : p === 'Medium' ? 'orange' : 'blue'}>{p}</Tag> },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (s) => <Tag color={s === 'Resolved' ? 'success' : s === 'In Progress' ? 'processing' : 'default'}>{s}</Tag>
    },
    {
      title: 'Xử lý',
      key: 'action',
      align: 'right',
      render: (_, r) => (
        <Space size="small">
          {r.status === 'Open' && (
            <Button size="small" type="dashed" icon={<LoadingOutlined />} onClick={() => handleUpdateStatus(r.id, 'In Progress')}>Tiếp nhận</Button>
          )}
          {r.status !== 'Resolved' && (
            <Button size="small" type="primary" icon={<CheckOutlined />} style={{ backgroundColor: '#10b981', borderColor: '#10b981' }} onClick={() => handleUpdateStatus(r.id, 'Resolved')}>Hoàn thành</Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }} title={<span><ToolOutlined /> Trung tâm tiếp nhận sự cố kỹ thuật (AD-HRM10)</span>}>
      <Table columns={columns} dataSource={tickets} rowKey="id" loading={loading} bordered={false} />
    </Card>
  );
};

export default SupportTicketManager;