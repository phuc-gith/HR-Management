import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Card, Input, Tag, Popconfirm, message } from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, FileTextOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import ContractFormModal from '../components/ContractFormModal';
import dayjs from 'dayjs';

const ContractList = () => {
  const [contracts, setContracts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Lấy dữ liệu hợp đồng kèm thông tin nhân viên (Join bảng)
  const fetchData = async () => {
    setLoading(true);
    try {
      // Kéo danh sách profiles để phục vụ selectbox lựa chọn nhân viên
      const { data: empData } = await supabase.from('profiles').select('id, full_name, email');
      setEmployees(empData || []);

      // Kéo danh sách hợp đồng
      const { data: contractData, error } = await supabase
        .from('contracts')
        .select(`
          *,
          profiles:employee_id (full_name, email)
        `);
      
      if (error) throw error;
      setContracts(contractData || []);
    } catch (err) {
      message.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  const loadInitialData = async () => {
    await fetchData();
  };
  loadInitialData();
}, []);

  const handleDelete = async (id) => {
    try {
      const { error } = await supabase.from('contracts').delete().eq('id', id);
      if (error) throw error;
      message.success('Đã hủy bỏ hợp đồng lao động thành công!');
      fetchData();
    } catch (err) {
      message.error('Lỗi khi xóa: ' + err.message);
    }
  };

  const handleSave = async (values) => {
    setSubmitLoading(true);
    try {
      if (editingContract) {
        const { error } = await supabase
          .from('contracts')
          .update(values)
          .eq('id', editingContract.id);
        if (error) throw error;
        message.success('Cập nhật hợp đồng thành công!');
      } else {
        const { error } = await supabase.from('contracts').insert([values]);
        if (error) throw error;
        message.success('Ký kết hợp đồng thành công!');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error('Lỗi lưu hợp đồng: ' + err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const columns = [
    { title: 'Số hợp đồng', dataIndex: 'contract_number', key: 'contract_number', render: (text) => <Space><FileTextOutlined style={{ color: '#1890ff' }} /><strong>{text}</strong></Space> },
    { title: 'Nhân sự', key: 'employee', render: (_, record) => record.profiles?.full_name || 'N/A' },
    { title: 'Loại hình', dataIndex: 'contract_type', key: 'contract_type', render: (type) => <Tag color="purple">{type}</Tag> },
    { 
      title: 'Lương cơ bản', 
      dataIndex: 'basic_salary', 
      key: 'basic_salary', 
      render: (salary) => <span style={{ fontWeight: 600, color: '#059669' }}>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(salary)}</span> 
    },
    { title: 'Ngày bắt đầu', dataIndex: 'start_date', key: 'start_date', render: (date) => dayjs(date).format('DD/MM/YYYY') },
    { title: 'Ngày hết hạn', dataIndex: 'end_date', key: 'end_date', render: (date) => date ? dayjs(date).format('DD/MM/YYYY') : 'Vô thời hạn' },
    {
      title: 'Hành động',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => { setEditingContract(record); setIsModalOpen(true); }}>Sửa</Button>
          <Popconfirm title="Cảnh báo huỷ hợp đồng" description="Bạn chắc chắn muốn xóa dữ liệu pháp lý này?" onConfirm={() => handleDelete(record.id)} okButtonProps={{ danger: true }}>
            <Button type="text" danger icon={<DeleteOutlined />}>Xóa</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const filteredContracts = contracts.filter(c => 
    c.contract_number?.toLowerCase().includes(searchText.toLowerCase()) || 
    c.profiles?.full_name?.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <Card 
      bordered={false}
      style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.05)', borderRadius: '12px' }}
      title={<span style={{ fontSize: '22px', fontWeight: 700, color: '#1f1f1f' }}>Quản lý Hợp đồng lao động (AD-HRM08)</span>}
      extra={
        <Button type="primary" size="large" icon={<PlusOutlined />} style={{ borderRadius: '8px', height: '42px', fontWeight: 500 }} onClick={() => { setEditingContract(null); setIsModalOpen(true); }}>
          Ký hợp đồng mới
        </Button>
      }
    >
      <div style={{ marginBottom: 24 }}>
        <Input 
          placeholder="Tìm kiếm theo mã số HĐ hoặc tên nhân viên..." 
          prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />} 
          value={searchText}
          onChange={e => setSearchText(e.target.value)}
          style={{ width: 380, borderRadius: '8px', height: '40px' }}
          allowClear
        />
      </div>

      <Table columns={columns} dataSource={filteredContracts} rowKey="id" loading={loading} bordered={false} pagination={{ pageSize: 5 }} />

      <ContractFormModal open={isModalOpen} editingContract={editingContract} employees={employees} loading={submitLoading} onCancel={() => setIsModalOpen(false)} onSave={handleSave} />
    </Card>
  );
};

export default ContractList;