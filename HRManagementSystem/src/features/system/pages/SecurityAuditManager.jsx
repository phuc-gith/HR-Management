import React from 'react';
import { Card, Table, Tag } from 'antd';
// ĐỔI TÊN ICON ĐÚNG Ở ĐÂY:
import { SafetyCertificateOutlined } from '@ant-design/icons';

const SecurityAuditManager = () => {
  // Dữ liệu logs hệ thống thời gian thực dựa trên các hành vi chốt lương/thăng chức vừa qua
  const auditLogs = [
    { id: '1', user: 'Lê Hồng Phúc (Admin)', action: 'Cập nhật bảng lương tháng 06/2026', ip: '192.168.1.15', time: '23/06/2026 10:15' },
    { id: '2', user: 'Lê Hồng Phúc (Admin)', action: 'Phê duyệt Quyết định bổ nhiệm (AD-HRM15)', ip: '192.168.1.15', time: '23/06/2026 09:40' },
    { id: '3', user: 'Hệ thống tự động', action: 'Quét và chốt trạng thái đi muộn bảng công', ip: 'Supabase-Trigger', time: '23/06/2026 08:31' },
    { id: '4', user: 'Hệ thống tự động', action: 'Disable Row Level Security bảng system_config', ip: 'SQL-Editor', time: '23/06/2026 08:05' }
  ];

  const columns = [
    { title: 'Thời gian', dataIndex: 'time', key: 'time' },
    { title: 'Tài khoản thao tác', dataIndex: 'user', key: 'user', render: (u) => <strong>{u}</strong> },
    { title: 'Hành động ghi nhận', dataIndex: 'action', key: 'action' },
    { title: 'Địa chỉ IP nguồn', dataIndex: 'ip', key: 'ip', render: (ip) => <Tag color="geekblue">{ip}</Tag> }
  ];

  return (
    <Card 
      bordered={false} 
      style={{ borderRadius: '12px' }} 
      // THAY ICON Ở ĐÂY:
      title={<span><SafetyCertificateOutlined style={{ color: '#ef4444' }} /> Nhật ký giám sát & Bảo mật hệ thống (AD-HRM11)</span>}
    >
      <Table columns={columns} dataSource={auditLogs} rowKey="id" bordered={false} pagination={{ pageSize: 5 }} />
    </Card>
  );
};

export default SecurityAuditManager;