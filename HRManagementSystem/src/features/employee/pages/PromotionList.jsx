import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Card, Tag, message, Timeline } from 'antd';
import { PlusOutlined, UpCircleOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import PromotionFormModal from '../components/PromotionFormModal';
import dayjs from 'dayjs';

const PromotionList = () => {
  const [promotions, setPromotions] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Lấy danh sách profiles kèm hợp đồng của họ để tính lương cũ
      const { data: empData } = await supabase.from('profiles').select('id, full_name, position, email, contracts(basic_salary)');
      setEmployees(empData || []);

      const { data: promoData, error } = await supabase
        .from('promotions')
        .select(`*, profiles:employee_id (full_name, email, department)`)
        .order('promotion_date', { ascending: false });
      
      if (error) throw error;
      setPromotions(promoData || []);
    } catch (err) { message.error('Lỗi tải dữ liệu: ' + err.message); } 
    finally { setLoading(false); }
  };

  useEffect(() => {
    const loadData = async () => { await fetchData(); };
    loadData();
  }, []);

  const handleSave = async (values) => {
    setSubmitLoading(true);
    try {
      // 1. Thêm bản ghi thăng tiến vào bảng promotions
      const { error: promoError } = await supabase.from('promotions').insert([values]);
      if (promoError) throw promoError;

      // 2. ĐỒNG BỘ: Tự động cập nhật thẳng chức vụ mới vào bảng profiles của nhân viên đó luôn!
      await supabase.from('profiles').update({ position: values.new_position }).eq('id', values.employee_id);

      message.success('Ban hành quyết định bổ nhiệm & thăng tiến thành công!');
      setIsModalOpen(false);
      fetchData();
    } catch (err) { message.error('Lỗi: ' + err.message); } 
    finally { setSubmitLoading(false); }
  };

  const columns = [
    { title: 'Nhân sự', key: 'employee', render: (_, record) => <div><strong>{record.profiles?.full_name}</strong><br/><span style={{ fontSize: '12px', color: '#64748b' }}>{record.profiles?.email}</span></div> },
    { title: 'Ngày hiệu lực', dataIndex: 'promotion_date', key: 'promotion_date', render: (date) => dayjs(date).format('DD/MM/YYYY') },
    { title: 'Thay đổi chức vụ', key: 'position_change', render: (_, record) => <Space><Tag color="default">{record.old_position}</Tag> <ArrowRightOutlined style={{ color: '#8c8c8c' }} /> <Tag color="goldsmith" style={{ background: '#fffbe6', borderColor: '#ffe58f', color: '#d46b08', fontWeight: 600 }}>{record.new_position}</Tag></Space> },
    { title: 'Thay đổi Lương cơ bản', key: 'salary_change', render: (_, record) => <Space><span style={{ textDecoration: 'line-through', color: '#8c8c8c' }}>{new Intl.NumberFormat('vi-VN').format(record.old_salary)}đ</span> <ArrowRightOutlined style={{ color: '#8c8c8c' }} /> <span style={{ fontWeight: 600, color: '#10b981' }}>{new Intl.NumberFormat('vi-VN').format(record.new_salary)}đ</span></Space> },
    { title: 'Lý do bổ nhiệm', dataIndex: 'reason', key: 'reason', render: (text) => <span style={{ color: '#595959', fontSize: '13px' }}>{text || 'Định kỳ'}</span> },
  ];

  return (
    <Card 
      bordered={false}
      style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.05)', borderRadius: '12px' }}
      title={<span style={{ fontSize: '22px', fontWeight: 700 }}><UpCircleOutlined style={{ color: '#eab308' }} /> Tiến trình & Lộ trình thăng tiến (AD-HRM15)</span>}
      extra={<Button type="primary" size="large" icon={<PlusOutlined />} style={{ borderRadius: '8px', background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)', border: 'none', boxShadow: '0 4px 10px rgba(234,179,8,0.25)' }} onClick={() => setIsModalOpen(true)}>Quyết định bổ nhiệm mới</Button>}
    >
      <Table columns={columns} dataSource={promotions} rowKey="id" loading={loading} bordered={false} pagination={{ pageSize: 5 }} />
      <PromotionFormModal open={isModalOpen} employees={employees} loading={submitLoading} onCancel={() => setIsModalOpen(false)} onSave={handleSave} />
    </Card>
  );
};

export default PromotionList;