import React, { useEffect, useState } from 'react';
import { Table, Card, Space, Select, Tag, DatePicker, Button, message, Popover, Input, TimePicker } from 'antd';
import { CalendarOutlined, CheckCircleOutlined, SearchOutlined, ClockCircleOutlined, EditOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import dayjs from 'dayjs';

const AttendanceManager = () => {
  const [attendanceData, setAttendanceData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(dayjs());
  const [searchName, setSearchName] = useState('');

  // Tải danh sách nhân sự và dữ liệu chấm công của tháng được chọn
  const fetchAttendance = async () => {
    setLoading(true);
    try {
      // 1. Lấy toàn bộ danh sách nhân viên trước
      const { data: empData } = await supabase.from('profiles').select('id, full_name, email, department');
      setEmployees(empData || []);

      // 2. Lấy dữ liệu chấm công trong tháng hiện tại
      const startOfMonth = selectedMonth.startOf('month').format('YYYY-MM-DD');
      const endOfMonth = selectedMonth.endOf('month').format('YYYY-MM-DD');

      const { data: attData, error } = await supabase
        .from('attendance')
        .select('*')
        .gte('check_date', startOfMonth)
        .lte('check_date', endOfMonth);

      if (error) throw error;
      setAttendanceData(attData || []);
    } catch (err) {
      message.error('Lỗi tải dữ liệu chấm công: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Tránh lỗi cascading renders bằng luồng bất đồng bộ cô lập
  useEffect(() => {
    const loadData = async () => {
      await fetchAttendance();
    };
    loadData();
  }, [selectedMonth]);

  // Hàm xử lý khi Admin cập nhật trạng thái công nhanh hoặc điểm danh hộ cho nhân viên
  const handleQuickCheckIn = async (employeeId, dateStr, status, checkInTime, checkOutTime) => {
    try {
      // Tìm xem ngày hôm đó nhân viên này đã có bản ghi nào chưa
      const existingRecord = attendanceData.find(
        (item) => item.employee_id === employeeId && item.check_date === dateStr
      );

      const recordBody = {
        employee_id: employeeId,
        check_date: dateStr,
        status: status,
        check_in: checkInTime ? checkInTime.format('HH:mm:ssZ') : null,
        check_out: checkOutTime ? checkOutTime.format('HH:mm:ssZ') : null,
      };

      if (existingRecord) {
        // Nếu có rồi thì Cập nhật (UPDATE)
        const { error } = await supabase
          .from('attendance')
          .update(recordBody)
          .eq('id', existingRecord.id);
        if (error) throw error;
      } else {
        // Nếu chưa có thì Thêm mới (INSERT)
        const { error } = await supabase.from('attendance').insert([recordBody]);
        if (error) throw error;
      }

      message.success('Cập nhật trạng thái công thành công!');
      fetchAttendance(); // Tải lại bảng dữ liệu
    } catch (err) {
      message.error('Lỗi lưu chấm công: ' + err.message);
    }
  };

  // Vẽ cấu trúc các cột cho Bảng: Hiển thị tên nhân viên và trạng thái chấm công của ngày hôm nay
  const todayStr = dayjs().format('YYYY-MM-DD');

  const columns = [
    {
      title: 'Nhân sự',
      key: 'employee',
      render: (_, record) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <strong style={{ color: '#1e293b', fontSize: '14px' }}>{record.full_name}</strong>
          <span style={{ color: '#64748b', fontSize: '12px' }}>{record.email}</span>
        </div>
      ),
    },
    {
      title: 'Phòng ban',
      dataIndex: 'department',
      key: 'department',
      render: (dept) => <Tag color="blue">{dept}</Tag>,
    },
    {
      title: `Trạng thái hôm nay (${dayjs().format('DD/MM')})`,
      key: 'today_status',
      render: (_, record) => {
        const todayRecord = attendanceData.find(
          (item) => item.employee_id === record.id && item.check_date === todayStr
        );

        const status = todayRecord?.status || 'Chưa chấm công';
        const checkIn = todayRecord?.check_in ? dayjs(todayRecord.check_in, 'HH:mm:ssZ').format('HH:mm') : '--:--';
        const checkOut = todayRecord?.check_out ? dayjs(todayRecord.check_out, 'HH:mm:ssZ').format('HH:mm') : '--:--';

        const statusColors = {
          Present: { color: 'success', text: 'Đi làm chuẩn giờ' },
          Late: { color: 'warning', text: 'Đi muộn' },
          Absent: { color: 'error', text: 'Vắng mặt' },
          'On Leave': { color: 'purple', text: 'Nghỉ phép' },
        };

        const config = statusColors[status] || { color: 'default', text: 'Chưa có dữ liệu' };

        return (
          <Space direction="vertical" size={2}>
            <Tag color={config.color} style={{ fontWeight: 500 }}>{config.text}</Tag>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              <ClockCircleOutlined /> Vào: {checkIn} | Ra: {checkOut}
            </span>
          </Space>
        );
      },
    },
    {
      title: 'Xử lý nhanh bàn kết toán',
      key: 'quick_action',
      align: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button 
            type="primary" 
            ghost 
            size="small"
            icon={<CheckCircleOutlined />}
            onClick={() => handleQuickCheckIn(record.id, todayStr, 'Present', dayjs().hour(8).minute(0), dayjs().hour(17).minute(30))}
          >
            Đủ công 8h-17h30
          </Button>
          <Button 
            danger 
            ghost 
            size="small"
            onClick={() => handleQuickCheckIn(record.id, todayStr, 'Absent', null, null)}
          >
            Báo vắng
          </Button>
        </Space>
      ),
    },
  ];

  const filteredEmployees = employees.filter((emp) =>
    emp.full_name?.toLowerCase().includes(searchName.toLowerCase())
  );

  return (
    <Card
      bordered={false}
      style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.05)', borderRadius: '12px' }}
      title={<span style={{ fontSize: '22px', fontWeight: 700, color: '#1f1f1f' }}><CalendarOutlined /> Quản lý & Giám sát Chấm công (AD-HRM02)</span>}
    >
      {/* Thanh công cụ lọc dữ liệu */}
      <Space style={{ marginBottom: 24 }} wrap>
        <Input
          placeholder="Tìm nhân viên theo tên..."
          prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          value={searchName}
          onChange={(e) => setSearchName(e.target.value)}
          style={{ width: 300, borderRadius: '8px', height: '40px' }}
          allowClear
        />
        <DatePicker
          picker="month"
          value={selectedMonth}
          onChange={(date) => date && setSelectedMonth(date)}
          style={{ height: '40px', borderRadius: '8px' }}
          format="Tháng MM / YYYY"
          allowClear={false}
        />
      </Space>

      {/* Bảng dữ liệu chấm công */}
      <Table
        columns={columns}
        dataSource={filteredEmployees}
        rowKey="id"
        loading={loading}
        bordered={false}
        pagination={{ pageSize: 5 }}
      />
    </Card>
  );
};

export default AttendanceManager;