import React, { useEffect, useState } from 'react';
import { Table, Card, Space, Button, Tag, message, Select, DatePicker, Modal, Form, Input } from 'antd';
import { SolutionOutlined, CalendarOutlined, MailOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import dayjs from 'dayjs';

const RecruitmentManager = () => {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [form] = Form.useForm();

  const fetchCandidates = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('candidates').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setCandidates(data || []);
    } catch (err) { message.error('Lỗi tải dữ liệu: ' + err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const loadData = async () => { await fetchCandidates(); };
    loadData();
  }, []);

  // Cập nhật trạng thái ứng viên hoặc đặt lịch phỏng vấn
  const handleUpdateStatus = async (id, status, extraFields = {}) => {
    try {
      const { error } = await supabase.from('candidates').update({ status, ...extraFields }).eq('id', id);
      if (error) throw error;
      message.success('Cập nhật trạng thái quy trình tuyển dụng thành công!');
      setIsModalOpen(false);
      fetchCandidates();
    } catch (err) { message.error('Lỗi hệ thống: ' + err.message); }
  };

  const columns = [
    { title: 'Ứng viên', key: 'candidate_name', render: (_, r) => <div><strong>{r.full_name}</strong><br/><span style={{ fontSize: '12px', color: '#64748b' }}>{r.email} | {r.phone}</span></div> },
    { title: 'Vị trí ứng tuyển', dataIndex: 'position_applied', key: 'position_applied', render: (pos) => <Tag color="blue">{pos}</Tag> },
    { 
      title: 'Trạng thái quy trình', 
      dataIndex: 'status', 
      key: 'status',
      render: (status) => {
        const config = {
          Applied: { color: 'blue', text: 'Vòng lọc hồ sơ (CV)' },
          Interviewing: { color: 'warning', text: 'Vòng phỏng vấn' },
          Offered: { color: 'success', text: 'Đã gửi Offer nhận việc' },
          Rejected: { color: 'error', text: 'Hồ sơ không đạt' }
        };
        return <Tag color={config[status]?.color} style={{ fontWeight: 600 }}>{config[status]?.text}</Tag>;
      }
    },
    { title: 'Lịch phỏng vấn', dataIndex: 'interview_date', key: 'interview_date', render: (date) => date ? dayjs(date).format('DD/MM/YYYY HH:mm') : <span style={{ color: '#bfbfbf', fontStyle: 'italic' }}>Chưa xếp lịch</span> },
    {
      title: 'Thao tác xử lý hồ sơ',
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Space size="small">
          {record.status === 'Applied' && (
            <Button type="primary" size="small" icon={<CalendarOutlined />} onClick={() => { setSelectedCandidate(record); setIsModalOpen(true); }}>Hẹn phỏng vấn</Button>
          )}
          {record.status === 'Interviewing' && (
            <Button size="small" style={{ backgroundColor: '#10b981', color: '#fff', borderColor: '#10b981' }} icon={<CheckCircleOutlined />} onClick={() => handleUpdateStatus(record.id, 'Offered')}>Thông qua / Gửi Offer</Button>
          )}
          {record.status !== 'Offered' && record.status !== 'Rejected' && (
            <Button danger size="small" icon={<CloseCircleOutlined />} onClick={() => handleUpdateStatus(record.id, 'Rejected')}>Loại hồ sơ</Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }} title={<span><SolutionOutlined style={{ color: '#2563eb' }} /> Phân hệ Quy trình Tuyển dụng & Sàng lọc Ứng viên (AD-HRM14)</span>}>
      <Table columns={columns} dataSource={candidates} rowKey="id" loading={loading} bordered={false} />

      {/* Modal sắp xếp lịch phỏng vấn */}
      <Modal open={isModalOpen} title={`Sắp xếp lịch hẹn phỏng vấn cho: ${selectedCandidate?.full_name}`} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={(v) => handleUpdateStatus(selectedCandidate.id, 'Interviewing', { interview_date: v.interview_date.format() })} style={{ marginTop: '20px' }}>
          <Form.Item name="interview_date" label="Chọn ngày giờ phỏng vấn" rules={[{ required: true, message: 'Vui lòng chọn thời gian!' }]}>
            <DatePicker showTime style={{ width: '100%' }} size="large" format="DD/MM/YYYY HH:mm" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default RecruitmentManager;