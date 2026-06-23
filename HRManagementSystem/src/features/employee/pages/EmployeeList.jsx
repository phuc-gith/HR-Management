import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Card, Input, Select, Tag, Popconfirm, message, Avatar } from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import EmployeeFormModal from '../components/EmployeeFormModal';

const EmployeeList = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterDept, setFilterDept] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('profiles').select('*');
      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      message.error('Lỗi tải danh sách: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadInitialData = async () => { await fetchEmployees(); };
    loadInitialData();
  }, []);

  const handleDeleteEmployee = async (id) => {
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
      message.success('Đã xóa nhân viên khỏi hệ thống!');
      fetchEmployees(); 
    } catch (error) { message.error('Không thể xóa: ' + error.message); }
  };

  const handleSaveEmployee = async (values) => {
    setSubmitLoading(true);
    try {
      if (editingEmployee) {
        const { error } = await supabase.from('profiles').update({
          full_name: values.full_name,
          department: values.department,
          position: values.position,
          role: values.role
        }).eq('id', editingEmployee.id);
        if (error) throw error;
        message.success('Cập nhật hồ sơ thành công!');
      } else {
        const randomId = crypto.randomUUID();
        const { error } = await supabase.from('profiles').insert([{ 
          id: randomId, 
          full_name: values.full_name,
          email: values.email,
          department: values.department,
          position: values.position,
          role: values.role,
          status: 'Active' 
        }]);
        if (error) throw error;
        message.success('Thêm nhân viên mới thành công!');
      }
      setIsModalOpen(false);
      fetchEmployees(); 
    } catch (error) { message.error('Lỗi lưu dữ liệu: ' + error.message); } 
    finally { setSubmitLoading(false); }
  };

  // Hàm tạo màu ngẫu nhiên cho Avatar dựa trên phòng ban để UI nhìn rực rỡ nhưng sang
  const getDeptColor = (dept) => {
    const colors = { Tech: '#87d068', HR: '#2db7f5', Sales: '#108ee9', Marketing: '#f50' };
    return colors[dept] || '#1890ff';
  };

  const columns = [
    {
      title: 'Nhân viên',
      key: 'user_info',
      render: (_, record) => (
        <Space size="middle">
          <Avatar 
            style={{ backgroundColor: getDeptColor(record.department), verticalAlign: 'middle' }} 
            size="large"
          >
            {record.full_name?.charAt(0).toUpperCase()}
          </Avatar>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600, color: '#141414', fontSize: '15px' }}>{record.full_name}</span>
            <span style={{ color: '#8c8c8c', fontSize: '13px' }}>{record.email}</span>
          </div>
        </Space>
      ),
    },
    { 
      title: 'Phòng ban', 
      dataIndex: 'department', 
      key: 'department', 
      render: (dept) => <Tag color="blue-hierarchy" style={{ borderRadius: '4px', padding: '2px 8px', fontWeight: 500, backgroundColor: '#e6f7ff', borderColor: '#91d5ff', color: '#1890ff' }}>{dept}</Tag> 
    },
    { title: 'Chức vụ', dataIndex: 'position', key: 'position', render: (text) => <span style={{ color: '#595959' }}>{text}</span> },
    { 
      title: 'Quyền hệ thống', 
      dataIndex: 'role', 
      key: 'role',
      render: (role) => (
        <Tag color={role === 'Admin' ? 'magenta' : 'cyan'} style={{ borderRadius: '12px', padding: '1px 10px' }}>
          {role}
        </Tag>
      )
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <BadgeTrạngThái status={status} />
      )
    },
    {
      title: 'Hành động',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button 
            type="text" 
            icon={<EditOutlined style={{ color: '#1890ff' }} />} 
            onClick={() => { setEditingEmployee(record); setIsModalOpen(true); }}
            style={{ borderRadius: '6px' }}
          >
            Sửa
          </Button>
          <Popconfirm
            title="Xác nhận xóa"
            description="Hành động này không thể hoàn tác. Xóa hồ sơ nhân viên?"
            onConfirm={() => handleDeleteEmployee(record.id)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const filteredEmployees = employees.filter(emp => {
    const matchSearch = emp.full_name?.toLowerCase().includes(searchText.toLowerCase()) || emp.email?.toLowerCase().includes(searchText.toLowerCase());
    const matchDept = filterDept ? emp.department === filterDept : true;
    return matchSearch && matchDept;
  });

  return (
    <Card 
      bordered={false}
      style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.05)', borderRadius: '12px' }}
      title={<span style={{ fontSize: '22px', fontWeight: 700, color: '#1f1f1f' }}>Quản lý Hồ sơ Nhân sự (AD-HRM01)</span>} 
      extra={
        <Button type="primary" size="large" icon={<PlusOutlined />} style={{ borderRadius: '8px', height: '42px', fontWeight: 500, boxShadow: '0 4px 10px rgba(24,144,255,0.3)' }} onClick={() => { setEditingEmployee(null); setIsModalOpen(true); }}>
          Thêm nhân viên
        </Button>
      }
    >
      <Space style={{ marginBottom: 24 }} wrap>
        <Input 
          placeholder="Tìm nhanh theo tên hoặc email..." 
          prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />} 
          value={searchText}
          onChange={e => setSearchText(e.target.value)}
          style={{ width: 320, borderRadius: '8px', height: '40px' }}
          allowClear
        />
        <Select 
          placeholder="Lọc theo phòng ban" 
          allowClear 
          style={{ width: 220, height: '40px' }}
          dropdownStyle={{ borderRadius: '8px' }}
          onChange={value => setFilterDept(value)}
        >
          <Select.Option value="Tech">Phòng Công nghệ (Tech)</Select.Option>
          <Select.Option value="HR">Phòng Nhân sự (HR)</Select.Option>
          <Select.Option value="Sales">Phòng Kinh doanh (Sales)</Select.Option>
          <Select.Option value="Marketing">Phòng Truyền thông (Marketing)</Select.Option>
        </Select>
      </Space>

      <Table 
        columns={columns} 
        dataSource={filteredEmployees} 
        rowKey="id" 
        loading={loading}
        className="custom-table"
        pagination={{ 
          pageSize: 5, 
          showTotal: (total) => `Tổng cộng ${total} nhân sự`,
          style: { marginTop: '20px' }
        }}
        style={{ background: '#fff' }}
      />

      <EmployeeFormModal 
        open={isModalOpen}
        editingEmployee={editingEmployee}
        loading={submitLoading}
        onCancel={() => setIsModalOpen(false)}
        onSave={handleSaveEmployee}
      />
    </Card>
  );
};

// Component nhỏ bổ trợ vẽ chấm tròn trạng thái tinh tế
const BadgeTrạngThái = ({ status }) => {
  const isActive = status === 'Active' || !status;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isActive ? '#52c41a' : '#ff4d4f', display: 'inline-block' }} />
      <span style={{ color: isActive ? '#52c41a' : '#ff4d4f', fontWeight: 500, fontSize: '13px' }}>{isActive ? 'Đang làm việc' : 'Đã nghỉ việc'}</span>
    </span>
  );
};

export default EmployeeList;