import React, { useEffect, useState } from 'react';
import { Table, Card, Space, Button, Tag, message, Popconfirm, Tooltip } from 'antd';
import { CheckOutlined, CloseOutlined, CoffeeOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import dayjs from 'dayjs';

const LeaveRequestsManager = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  // 1. Tải toàn bộ đơn nghỉ phép kèm thông tin nhân viên (Join profiles)
  const fetchLeaveRequests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('leave_requests')
        .select(`
          *,
          profiles:employee_id (full_name, email, department)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (err) {
      message.error('Lỗi tải danh sách đơn từ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchLeaveRequests();
    };
    loadData();

    const channel = supabase
      .channel('admin-leave-requests')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'leave_requests' },
        () => fetchLeaveRequests()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // 2. Hàm xử lý Duyệt hoặc Từ chối đơn từ (AD-HRM05)
  const handleUpdateStatus = async (id, newStatus) => {
    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;
      message.success(`Đã ${newStatus === 'Approved' ? 'phê duyệt' : 'từ chối'} đơn nghỉ phép!`);
      fetchLeaveRequests(); // Reload lại bảng thông tin
    } catch (err) {
      message.error('Lỗi cập nhật trạng thái đơn: ' + err.message);
    }
  };

  // Cấu hình các cột hiển thị trên bảng quản trị
  const columns = [
    {
      title: 'Nhân sự gửi đơn',
      key: 'employee',
      render: (_, record) => (
        <div>
          <strong style={{ color: '#1e293b' }}>{record.profiles?.full_name || 'N/A'}</strong><br />
          <span style={{ fontSize: '12px', color: '#64748b' }}>{record.profiles?.email}</span>
        </div>
      ),
    },
    {
      title: 'Phòng ban',
      key: 'dept',
      render: (_, record) => <Tag color="blue">{record.profiles?.department || 'N/A'}</Tag>
    },
    {
      title: 'Loại hình nghỉ',
      dataIndex: 'leave_type',
      key: 'leave_type',
      render: (type) => <Tag color="purple" style={{ fontWeight: 500 }}>{type}</Tag>
    },
    {
      title: 'Thời gian xin nghỉ',
      key: 'duration',
      render: (_, record) => {
        const start = dayjs(record.start_date);
        const end = dayjs(record.end_date);
        const days = end.diff(start, 'day') + 1;
        return (
          <div>
            <span>{start.format('DD/MM/YYYY')} - {end.format('DD/MM/YYYY')}</span><br />
            <span style={{ fontSize: '12px', color: '#2563eb', fontWeight: 600 }}>(Tổng: {days} ngày)</span>
          </div>
        );
      }
    },
    {
      title: 'Lý do xin nghỉ',
      dataIndex: 'reason',
      key: 'reason',
      width: 250,
      render: (text) => <span style={{ color: '#475569', fontSize: '13px' }}>{text}</span>
    },
    {
      title: 'Trạng thái đơn',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const config = {
          Pending: { color: 'orange', text: 'Chờ duyệt' },
          Approved: { color: 'green', text: 'Đã phê duyệt' },
          Rejected: { color: 'red', text: 'Đã từ chối' }
        };
        const current = config[status] || config.Pending;
        return <Tag color={current.color} style={{ padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>{current.text}</Tag>;
      }
    },
    {
      title: 'Thao tác cấp quyền',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        record.status === 'Pending' ? (
          <Space size="small">
            <Tooltip title="Phê duyệt đơn">
              <Popconfirm title="Xác nhận phê duyệt đơn này?" onConfirm={() => handleUpdateStatus(record.id, 'Approved')}>
                <Button type="primary" shape="circle" icon={<CheckCircleOutlined style={{ color: '#fff' }} />} style={{ backgroundColor: '#10b981', borderColor: '#10b981' }} />
              </Popconfirm>
            </Tooltip>
            
            <Tooltip title="Từ chối đơn">
              <Popconfirm title="Xác nhận từ chối đơn này?" onConfirm={() => handleUpdateStatus(record.id, 'Rejected')} okButtonProps={{ danger: true }}>
                <Button type="primary" danger shape="circle" icon={<CloseOutlined />} />
              </Popconfirm>
            </Tooltip>
          </Space>
        ) : (
          <span style={{ color: '#94a3b8', fontSize: '13px', fontStyle: 'italic' }}>Đã xử lý dữ liệu</span>
        )
      ),
    },
  ];

  return (
    <Card
      bordered={false}
      style={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}
      title={<span style={{ fontSize: '22px', fontWeight: 700, color: '#1f1f1f' }}><CoffeeOutlined /> Phê duyệt & Quản lý Đơn nghỉ phép (AD-HRM05)</span>}
    >
      <Table
        columns={columns}
        dataSource={requests}
        rowKey="id"
        loading={loading}
        bordered={false}
        pagination={{ pageSize: 5 }}
      />
    </Card>
  );
};

// Khai báo bổ sung icon check cho chuẩn
const CheckCircleOutlined = () => <CheckOutlined />;

export default LeaveRequestsManager;
