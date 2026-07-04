import React, { useEffect, useState } from 'react';
import { Table, Card, Space, Button, Input, DatePicker, Row, Col, Form, Select, message, Popconfirm, Tag } from 'antd';
import { BookOutlined, PlusOutlined, CheckCircleOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { supabase } from '../../../../services/supabaseClient';

const TrainingManager = () => {
  const [courses, setCourses] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [courseForm] = Form.useForm();
  const [assignForm] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [{ data: courseData, error: courseError }, { data: empData, error: empError }, { data: enrollmentData, error: enrollmentError }] =
        await Promise.all([
          supabase.from('training_courses').select('*').order('created_at', { ascending: false }),
          supabase.from('profiles').select('id, full_name, department').order('full_name', { ascending: true }),
          supabase
            .from('employee_training')
            .select(`
              id,
              employee_id,
              course_id,
              status,
              enrolled_at,
              profiles:employee_id (full_name, department),
              training_courses:course_id (course_name)
            `)
            .order('enrolled_at', { ascending: false }),
        ]);

      if (courseError) throw courseError;
      if (empError) throw empError;
      if (enrollmentError) throw enrollmentError;
      setCourses(courseData || []);
      setEmployees(empData || []);
      setEnrollments(enrollmentData || []);
    } catch (err) {
      message.error('Lỗi tải dữ liệu đào tạo: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const channel = supabase
      .channel('admin-training-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'employee_training' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'training_courses' }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleCreateCourse = async (values) => {
    try {
      const [startDate, endDate] = values.course_dates || [];
      const { error } = await supabase.from('training_courses').insert([
        {
          course_name: values.course_name,
          trainer: values.trainer || null,
          start_date: startDate ? startDate.format('YYYY-MM-DD') : null,
          end_date: endDate ? endDate.format('YYYY-MM-DD') : null,
          description: values.description || null,
        },
      ]);

      if (error) throw error;
      message.success('Đã tạo khóa đào tạo.');
      courseForm.resetFields();
      fetchData();
    } catch (err) {
      message.error('Lỗi tạo khóa đào tạo: ' + err.message);
    }
  };

  const handleAssignCourse = async (values) => {
    try {
      const { error } = await supabase.from('employee_training').insert([
        {
          employee_id: values.employee_id,
          course_id: values.course_id,
          status: 'In Progress',
        },
      ]);

      if (error) throw error;
      message.success('Đã gán khóa đào tạo cho nhân viên.');
      assignForm.resetFields();
      fetchData();
    } catch (err) {
      message.error('Lỗi gán khóa đào tạo: ' + err.message);
    }
  };

  const handleUpdateTraining = async (id, status) => {
    try {
      const { error } = await supabase.from('employee_training').update({ status }).eq('id', id);
      if (error) throw error;
      message.success('Đã cập nhật trạng thái đào tạo.');
      fetchData();
    } catch (err) {
      message.error(err.message);
    }
  };

  const courseColumns = [
    { title: 'Khóa đào tạo', dataIndex: 'course_name', key: 'course_name', render: (value) => <strong>{value}</strong> },
    { title: 'Giảng viên', dataIndex: 'trainer', key: 'trainer', render: (value) => value || 'Chưa cập nhật' },
    {
      title: 'Thời gian',
      key: 'course_dates',
      render: (_, record) => {
        if (!record.start_date && !record.end_date) return 'Chưa cấu hình';
        return `${record.start_date ? dayjs(record.start_date).format('DD/MM/YYYY') : '--'} - ${record.end_date ? dayjs(record.end_date).format('DD/MM/YYYY') : '--'}`;
      },
    },
    { title: 'Mô tả', dataIndex: 'description', key: 'description', ellipsis: true },
  ];

  const enrollmentColumns = [
    { title: 'Học viên', key: 'emp_name', render: (_, record) => <strong>{record.profiles?.full_name || 'Chưa có tên'}</strong> },
    { title: 'Phòng ban', key: 'emp_dept', render: (_, record) => <Tag color="blue">{record.profiles?.department || 'Chưa cập nhật'}</Tag> },
    { title: 'Khóa đào tạo', key: 'course', render: (_, record) => record.training_courses?.course_name || 'Chưa chọn khóa' },
    {
      title: 'Ngày đăng ký',
      dataIndex: 'enrolled_at',
      key: 'enrolled_at',
      render: (value) => (value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '--'),
    },
    {
      title: 'Tiến độ',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const config = {
          Pending: { color: 'orange', text: 'Chờ duyệt' },
          'In Progress': { color: 'blue', text: 'Đang học' },
          Completed: { color: 'success', text: 'Đã hoàn thành' },
          Rejected: { color: 'red', text: 'Từ chối' },
        };
        const current = config[status] || config.Pending;
        return <Tag color={current.color}>{current.text}</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        <Space>
          {record.status === 'Pending' && (
            <>
              <Button type="primary" size="small" onClick={() => handleUpdateTraining(record.id, 'In Progress')}>Duyệt</Button>
              <Button danger size="small" onClick={() => handleUpdateTraining(record.id, 'Rejected')}>Từ chối</Button>
            </>
          )}
          {record.status === 'In Progress' && (
            <Popconfirm title="Xác nhận hoàn thành khóa học?" onConfirm={() => handleUpdateTraining(record.id, 'Completed')}>
              <Button type="text" style={{ color: '#10b981' }} icon={<CheckCircleOutlined />} size="small">Hoàn thành</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<span><PlusOutlined /> Tạo khóa đào tạo</span>} variant="borderless" style={{ borderRadius: 12 }}>
            <Form form={courseForm} layout="vertical" onFinish={handleCreateCourse}>
              <Form.Item name="course_name" label="Tên khóa học" rules={[{ required: true, message: 'Vui lòng nhập tên khóa học.' }]}>
                <Input placeholder="Ví dụ: ReactJS nâng cao" />
              </Form.Item>
              <Form.Item name="trainer" label="Giảng viên">
                <Input placeholder="Tên giảng viên hoặc đơn vị đào tạo" />
              </Form.Item>
              <Form.Item name="course_dates" label="Thời gian khóa học">
                <DatePicker.RangePicker style={{ width: '100%' }} format="YYYY/MM/DD" />
              </Form.Item>
              <Form.Item name="description" label="Mô tả">
                <Input.TextArea rows={3} placeholder="Nội dung chính của khóa đào tạo" />
              </Form.Item>
              <Button type="primary" htmlType="submit" icon={<BookOutlined />}>Tạo khóa đào tạo</Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<span><UsergroupAddOutlined /> Gán nhân viên vào khóa</span>} variant="borderless" style={{ borderRadius: 12 }}>
            <Form form={assignForm} layout="vertical" onFinish={handleAssignCourse}>
              <Form.Item name="employee_id" label="Nhân viên" rules={[{ required: true, message: 'Vui lòng chọn nhân viên.' }]}>
                <Select placeholder="Chọn nhân viên" showSearch optionFilterProp="children">
                  {employees.map((employee) => (
                    <Select.Option key={employee.id} value={employee.id}>{employee.full_name} - {employee.department || 'Chưa phòng ban'}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="course_id" label="Khóa đào tạo" rules={[{ required: true, message: 'Vui lòng chọn khóa đào tạo.' }]}>
                <Select placeholder="Chọn khóa đào tạo" showSearch optionFilterProp="children">
                  {courses.map((course) => (
                    <Select.Option key={course.id} value={course.id}>{course.course_name}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
              <Button type="primary" htmlType="submit">Gán khóa học</Button>
            </Form>
          </Card>
        </Col>
      </Row>

      <Card title="Danh sách khóa đào tạo" variant="borderless" style={{ borderRadius: 12 }}>
        <Table columns={courseColumns} dataSource={courses} rowKey="id" loading={loading} pagination={{ pageSize: 5 }} />
      </Card>

      <Card title="Đăng ký đào tạo của nhân viên" variant="borderless" style={{ borderRadius: 12 }}>
        <Table columns={enrollmentColumns} dataSource={enrollments} rowKey="id" loading={loading} pagination={{ pageSize: 6 }} />
      </Card>
    </Space>
  );
};

export default TrainingManager;
