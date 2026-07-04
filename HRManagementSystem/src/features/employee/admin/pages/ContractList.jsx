import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Form, Input, InputNumber, Select, Typography, Tag, message, DatePicker } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { supabase } from '../../../../services/supabaseClient';
import dayjs from 'dayjs';

const { Title } = Typography;

const ContractManager = () => {
  const [contracts, setContracts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const contractType = Form.useWatch('contract_type', form);

  const requiresDuration = contractType && contractType !== 'Hợp đồng vô thời hạn';

  useEffect(() => {
    form.setFieldValue('contract_dates', undefined);
  }, [contractType, form]);

  const validateContractDates = (_, value) => {
    if (!requiresDuration) return Promise.resolve();
    if (!value || value.length !== 2) {
      return Promise.reject(new Error('Vui lòng chọn ngày bắt đầu và ngày kết thúc!'));
    }

    const [startDate, endDate] = value;
    const durationMonths = endDate.diff(startDate, 'month', true);

    if (contractType === 'Hợp đồng thử việc' && (durationMonths < 3 || durationMonths > 6)) {
      return Promise.reject(new Error('Hợp đồng thử việc phải từ 3 đến 6 tháng!'));
    }

    if (contractType === 'Hợp đồng có thời hạn' && (durationMonths < 12 || durationMonths > 60)) {
      return Promise.reject(new Error('Hợp đồng có thời hạn phải từ 1 đến 5 năm!'));
    }

    return Promise.resolve();
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: empData } = await supabase.from('profiles').select('id, full_name, email');
      setEmployees(empData || []);

      const { data: contractData } = await supabase
        .from('contracts')
        .select('*, profiles(full_name)')
        .order('created_at', { ascending: false });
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

  const handleCreateContract = async (values) => {
    try {
      const [startDate, endDate] = values.contract_dates || [];

      const { error: contractError } = await supabase
        .from('contracts')
        .insert([
          {
            employee_id: values.employee_id,
            contract_number: values.contract_number,
            contract_type: values.contract_type,
            basic_salary: values.base_salary,
            start_date: startDate ? startDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
            end_date: endDate ? endDate.format('YYYY-MM-DD') : null,
            status: 'Active'
          }
        ]);
      if (contractError) throw contractError;

      const { error: profileError } = await supabase
        .from('profiles')
        .update({ base_salary: values.base_salary })
        .eq('id', values.employee_id);
      if (profileError) throw profileError;

      message.success('Ký kết hợp đồng thành công!');
      setIsModalOpen(false);
      form.resetFields();
      fetchData();
    } catch (err) {
      message.error('Lỗi ký hợp đồng: ' + err.message);
    }
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: ['profiles', 'full_name'], key: 'emp_name' },
    { title: 'Mã hợp đồng', dataIndex: 'contract_number', key: 'contract_number' },
    { title: 'Loại hợp đồng', dataIndex: 'contract_type', key: 'contract_type' },
    {
      title: 'Thời hạn',
      key: 'duration',
      render: (_, record) => record.end_date
        ? `${dayjs(record.start_date).format('DD/MM/YYYY')} - ${dayjs(record.end_date).format('DD/MM/YYYY')}`
        : 'Vô thời hạn',
    },
    {
      title: 'Mức lương hợp đồng',
      key: 'salary',
      render: (_, record) => `${new Intl.NumberFormat('vi-VN').format(record.basic_salary || 0)}đ`
    },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (st) => <Tag color="green">{st}</Tag> }
  ];

  return (
    <Card 
      variant="borderless" 
      style={{ borderRadius: '12px' }} 
      title={<Title level={4} style={{ margin: 0 }}>📜 Quản lý Hợp đồng lao động (AD-HRM08)</Title>} 
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>Ký hợp đồng mới</Button>}
    >
      <Table columns={columns} dataSource={contracts} rowKey="id" loading={loading} />

      <Modal 
        title="Ký kết hợp đồng lao động mới" 
        open={isModalOpen} 
        onCancel={() => setIsModalOpen(false)} 
        onOk={() => form.submit()} 
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={handleCreateContract}>
          <Form.Item name="employee_id" label="Chọn nhân viên ký kết" rules={[{ required: true, message: 'Vui lòng chọn nhân viên!' }]}>
            <Select placeholder="-- Chọn nhân viên --">
              {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.full_name} ({e.email})</Select.Option>)}
            </Select>
          </Form.Item>

          <Form.Item
            name="contract_number"
            label="Mã hợp đồng"
            rules={[{ required: true, message: 'Vui lòng nhập mã hợp đồng!' }]}
          >
            <Input placeholder="Ví dụ: HDLD-2026-001" />
          </Form.Item>

          <Form.Item name="contract_type" label="Loại hợp đồng" rules={[{ required: true, message: 'Vui lòng chọn loại hợp đồng!' }]}>
            <Select placeholder="-- Chọn loại --">
              <Select.Option value="Hợp đồng thử việc">Hợp đồng thử việc</Select.Option>
              <Select.Option value="Hợp đồng có thời hạn">Hợp đồng có thời hạn</Select.Option>
              <Select.Option value="Hợp đồng vô thời hạn">Hợp đồng vô thời hạn</Select.Option>
            </Select>
          </Form.Item>

          {requiresDuration && (
            <Form.Item
              name="contract_dates"
              label="Thời gian hợp đồng"
              rules={[{ validator: validateContractDates }]}
            >
              <DatePicker.RangePicker
                style={{ width: '100%' }}
                format="YYYY/MM/DD"
                placeholder={['Ngày bắt đầu', 'Ngày kết thúc']}
              />
            </Form.Item>
          )}

          <Form.Item name="base_salary" label="Mức lương thỏa thuận (VNĐ)" rules={[{ required: true, message: 'Vui lòng nhập mức lương!' }]}>
            <InputNumber style={{ width: '100%' }} formatter={v => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={v => v.replace(/(,*)/g, '')} placeholder="12,000,000" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default ContractManager;
