import React, { useEffect, useState } from 'react';
import { Table, Card, Space, Button, Input, DatePicker, Row, Col, Form, Select, message, Popconfirm, Tag } from 'antd';
import { BookOutlined, PlusOutlined, CheckCircleOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import dayjs from 'dayjs';

const TrainingManager = () => {
  const [courses, setCourses] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(false);

  const [courseForm] = Form.useForm();
  const [assignForm] = Form.useForm();

  // Tải toàn bộ dữ liệu liên quan đến phân hệ đào tạo
  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: cData } = await supabase.from('training_courses').select('*').order('created_at', { ascending: false });
      setCourses(cData || []);

      const { data: eData } = await supabase.from('profiles').select('id, full_name, department');
      setEmployees(eData || []);

      const { data: ebData, error } = await supabase
        .from('employee_training')
        .select(`
          id, employee_id, course_id, status,
          profiles:employee_id (full_name, department),
          training_courses:course_id (course_name)
        `);
      if (error) throw error;
      setEnrollments(ebData || []);
    } catch (err) {
      message.error('Lỗi tải dữ liệu đào tạo: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => { await fetchData(); };
    loadData();
  }, []);

  // 1. Thêm mới một khóa học
  const handleCreateCourse = async (values) => {
    try {
      const courseBody = {
        course_name: values.course_name,
        trainer: values.trainer,
        start_date: values.dates[0].format('YYYY-MM-DD'),
        end_date: values.dates[1].format('YYYY-MM-DD'),
        description: values.description
      };
      
      const { error } = await supabase.from('training_courses').insert([courseBody]);
      if (error) throw error;
      message.success('Khởi tạo chương trình đào tạo mới thành công!');
      courseForm.resetFields();
      fetchData();
    } catch (err) { message.error(err.message); }
  };

  // 2. Chỉ định nhân viên tham gia lớp học
  const handleAssignEmployee = async (values) => {
    try {
      const { error } = await supabase.from('employee_training').insert([values]);
      if (error) throw error;
      message.success('Đã thêm nhân sự vào danh sách đào tạo!');
      assignForm.resetFields();
      fetchData();
    } catch (err) {
      message.error('Nhân viên này đã được ghi danh vào khóa học từ trước!');
    }
  };

  // 3. Cập nhật trạng thái Hoàn thành khóa học cho nhân viên
  const handleCompleteTraining = async (id) => {
    try {
      const { error } = await supabase.from('employee_training').update({ status: 'Completed' }).eq('id', id);
      if (error) throw error;
      message.success('Xác nhận nhân sự đã hoàn thành khóa sát hạch đào tạo!');
      fetchData();
    } catch (err) { message.error(err.message); }
  };

  const courseColumns = [
    { title: 'Chương trình đào tạo', dataIndex: 'course_name', key: 'course_name', render: (text) => <strong>{text}</strong> },
    { title: 'Giảng viên/Đơn vị', dataIndex: 'trainer', key: 'trainer' },
    { title: 'Thời gian học', key: 'duration', render: (_, r) => `${dayjs(r.start_date).format('DD/MM')} - ${dayjs(r.end_date).format('DD/MM/YYYY')}` },
  ];

  const enrollmentColumns = [
    { title: 'Học viên', key: 'emp_name', render: (_, r) => <strong>{r.profiles?.full_name}</strong> },
    { title: 'Phòng ban', key: 'emp_dept', render: (_, r) => <Tag color="blue">{r.profiles?.department}</Tag> },
    { title: 'Khóa học tham gia', key: 'c_name', render: (_, r) => <span style={{ color: '#0284c7', fontWeight: 500 }}>{r.training_courses?.course_name}</span> },
    { 
      title: 'Tiến độ', 
      dataIndex: 'status', 
      key: 'status',
      render: (status) => <Tag color={status === 'Completed' ? 'success' : 'orange'}>{status === 'Completed' ? 'Đã tốt nghiệp' : 'Đang tập huấn'}</Tag>
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        record.status === 'In Progress' && (
          <Popconfirm title="Xác nhận hoàn thành" description="Cấp chứng nhận hoàn thành khóa học cho nhân sự?" onConfirm={() => handleCompleteTraining(record.id)}>
            <Button type="text" style={{ color: '#10b981' }} icon={<CheckCircleOutlined />} size="small">Tốt nghiệp</Button>
          </Popconfirm>
        )
      ),
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {/* KHU VỰC 1: TẠO KHÓA HỌC MỚI */}
      <Row gutter={24}>
        <Col span={10}>
          <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 10px rgba(0,0,0,0.02)' }} title={<span><PlusOutlined /> Khởi tạo chương trình đào tạo</span>}>
            <Form form={courseForm} layout="vertical" onFinish={handleCreateCourse}>
              <Form.Item name="course_name" label="Tên khóa học / Tập huấn" rules={[{ required: true, message: 'Nhập tên khóa học!' }]}>
                <Input placeholder="Ví dụ: Đào tạo Quy trình Nghiệp vụ Bảo mật" size="large" />
              </Form.Item>
              <Form.Item name="trainer" label="Giảng viên / Chuyên gia phụ trách" rules={[{ required: true, message: 'Nhập tên người hướng dẫn!' }]}>
                <Input placeholder="Ví dụ: Đội ngũ Tech Lead" size="large" />
              </Form.Item>
              <Form.Item name="dates" label="Thời gian diễn ra lớp học" rules={[{ required: true, message: 'Chọn thời gian học!' }]}>
                <DatePicker.RangePicker style={{ width: '100%' }} size="large" format="DD/MM/YYYY" />
              </Form.Item>
              <Form.Item name="description" label="Nội dung tóm tắt khóa học">
                <Input.TextArea placeholder="Nhập mục tiêu đào tạo..." rows={2} />
              </Form.Item>
              <Button type="primary" htmlType="submit" style={{ width: '100%', height: '40px', borderRadius: '8px' }}>Mở lớp đào tạo</Button>
            </Form>
          </Card>
        </Col>
        <Col span={14}>
          <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 10px rgba(0,0,0,0.02)', height: '100%' }} title={<span><BookOutlined /> Lịch trình các lớp học hiện tại</span>}>
            <Table columns={courseColumns} dataSource={courses} rowKey="id" loading={loading} pagination={{ pageSize: 3 }} bordered={false} />
          </Card>
        </Col>
      </Row>

      {/* KHU VỰC 2: GHI DANH NHÂN VIÊN VÀ QUẢN LÝ TIẾN ĐỘ */}
      <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }} title={<span><UsergroupAddOutlined /> Điều phối & Theo dõi Tiến độ Đào tạo Nhân sự (AD-HRM06)</span>}>
        <div style={{ marginBottom: 24, padding: '16px', background: '#f8fafc', borderRadius: '8px' }}>
          <Form form={assignForm} layout="inline" onFinish={handleAssignEmployee}>
            <Form.Item name="employee_id" style={{ width: 280 }} rules={[{ required: true, message: 'Chọn nhân viên!' }]}>
              <Select placeholder="Lựa chọn nhân sự đi học" size="large">
                {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.full_name} ({e.department})</Select.Option>)}
              </Select>
            </Form.Item>
            <Form.Item name="course_id" style={{ width: 300 }} rules={[{ required: true, message: 'Chọn khóa học!' }]}>
              <Select placeholder="Chọn lớp học muốn ghi danh" size="large">
                {courses.map(c => <Select.Option key={c.id} value={c.id}>{c.course_name}</Select.Option>)}
              </Select>
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" size="large" style={{ borderRadius: '8px' }}>Ghi danh lớp học</Button>
            </Form.Item>
          </Form>
        </div>

        <Table columns={enrollmentColumns} dataSource={enrollments} rowKey="id" loading={loading} pagination={{ pageSize: 5 }} bordered={false} />
      </Card>
    </Space>
  );
};

export default TrainingManager;