import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Progress, Space, App } from 'antd';
import { UserOutlined, FileTextOutlined, DollarOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import dayjs from 'dayjs';

const MainDashboard = () => {
  const { message } = App.useApp(); // Dùng hook context mới để hiển thị thông báo không lỗi
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ employees: 0, contracts: 0, payroll: 0 });
  const [deptStats, setDeptStats] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState({ presentPct: 0, latePct: 0, absentPct: 0 });

  const loadRealtimeDashboardData = async () => {
    setLoading(true);
    const todayStr = dayjs().format('YYYY-MM-DD');
    const currentMonthStr = dayjs().format('YYYY-MM');

    try {
      const { data: allProfiles } = await supabase.from('profiles').select('department');
      const { count: empCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      const { count: contractCount } = await supabase.from('contracts').select('*', { count: 'exact', head: true });
      const { data: salaryData, error: salaryError } = await supabase
  .from('payroll')
  .select('net_salary')
  .eq('payroll_month', currentMonthStr);

if (salaryError) throw salaryError;

      const totalSalary = salaryData?.reduce((sum, item) => sum + parseFloat(item.net_salary), 0) || 0;
      setStats({ employees: empCount || 0, contracts: contractCount || 0, payroll: totalSalary });

      if (allProfiles && allProfiles.length > 0) {
        const totalEmps = allProfiles.length;
        const deptCounts = allProfiles.reduce((acc, curr) => {
          const dept = curr.department || 'Chưa phân phòng';
          acc[dept] = (acc[dept] || 0) + 1;
          return acc;
        }, {});

        const formattedDepts = Object.keys(deptCounts).map(dept => ({
          name: dept,
          percentage: Math.round((deptCounts[dept] / totalEmps) * 100)
        })).sort((a, b) => b.percentage - a.percentage);

        setDeptStats(formattedDepts);
      }

      const { data: todayAttendance } = await supabase.from('attendance').eq('check_date', todayStr);
      const totalStaff = empCount || 0;
      if (totalStaff > 0) {
        const presentCount = todayAttendance?.filter(a => a.status === 'Present').length || 0;
        const lateCount = todayAttendance?.filter(a => a.status === 'Late').length || 0;
        const absentCount = totalStaff - (presentCount + lateCount);

        setAttendanceStats({
          presentPct: Math.round((presentCount / totalStaff) * 100),
          latePct: Math.round((lateCount / totalStaff) * 100),
          absentPct: Math.round((absentCount / totalStaff) * 100)
        });
      }
    } catch (err) {
      message.error('Lỗi tải dữ liệu Dashboard: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadRealtimeDashboardData = async () => {
      setLoading(true);
      const todayStr = dayjs().format('YYYY-MM-DD');
      const currentMonthStr = dayjs().format('YYYY-MM');

      try {
        // --- TẦNG 1: QUÉT HỒ SƠ NHÂN SỰ ĐỂ TÍNH QUY MÔ VÀ PHÒNG BAN ---
        const { data: allProfiles, error: profileError } = await supabase
          .from('profiles')
          .select('department');
        
        if (profileError) throw profileError;
        
        const empCount = allProfiles?.length || 0;

        // Tính toán tỷ lệ phần trăm phòng ban
        if (allProfiles && allProfiles.length > 0) {
          const totalEmps = allProfiles.length;
          const deptCounts = allProfiles.reduce((acc, curr) => {
            const dept = curr.department || 'Chưa phân phòng';
            acc[dept] = (acc[dept] || 0) + 1;
            return acc;
          }, {});

          const formattedDepts = Object.keys(deptCounts).map(dept => ({
            name: dept,
            percentage: Math.round((deptCounts[dept] / totalEmps) * 100)
          })).sort((a, b) => b.percentage - a.percentage);

          setDeptStats(formattedDepts);
        }

        // --- TẦNG 2: ĐẾM SỐ LƯỢNG HỢP ĐỒNG LAO ĐỘNG ---
        const { data: allContracts, error: contractError } = await supabase
          .from('contracts')
          .select('id');
        
        if (contractError) throw contractError;
        
        const contractCount = allContracts?.length || 0;

        // --- TẦNG 3: TÍNH TOÁN QUỸ LƯƠNG GIẢI NGÂN (METHOD CHAINING CHUẨN) ---
        const { data: salaryData, error: salaryError } = await supabase
          .from('payroll')
          .select('net_salary')
          .eq('payroll_month', currentMonthStr);

        if (salaryError) throw salaryError;

        const totalSalary = salaryData?.reduce((sum, item) => sum + parseFloat(item.net_salary), 0) || 0;
        
        // Cập nhật State cho bộ 3 KPI hàng đầu
        setStats({ employees: empCount, contracts: contractCount, payroll: totalSalary });

        // --- TẦNG 4: CHẤM CÔNG HÔM NAY ---
        const { data: todayAttendance, error: attendanceError } = await supabase
          .from('attendance')
          .eq('check_date', todayStr);

        if (attendanceError) throw attendanceError;

        if (empCount > 0) {
          const presentCount = todayAttendance?.filter(a => a.status === 'Present').length || 0;
          const lateCount = todayAttendance?.filter(a => a.status === 'Late').length || 0;
          const absentCount = empCount - (presentCount + lateCount);

          setAttendanceStats({
            presentPct: Math.round((presentCount / empCount) * 100),
            latePct: Math.round((lateCount / empCount) * 100),
            absentPct: Math.round((absentCount / empCount) * 100)
          });
        }
      } catch (err) {
        if (globalMessage) {
          globalMessage.error('Lỗi tải dữ liệu Dashboard: ' + err.message);
        } else {
          console.error('Dashboard Error:', err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    loadRealtimeDashboardData();
  }, []);
  const progressColors = ['#3b82f6', '#10b981', '#eab308', '#ef4444', '#8b5cf6'];

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <h2 style={{ margin: 0, fontWeight: 700, color: '#1f2937' }}>Tổng quan Hệ thống</h2>
      
      {/* KHỐI KPI - SỬA HẾT THÀNH VARIANT BORDERLESS VÀ STYLES CONTENT */}
      <Row gutter={24}>
        <Col span={8}>
          <Card variant="borderless" style={{ borderRadius: '12px' }} loading={loading}>
            <Statistic 
              title="Tổng quy mô Nhân sự" 
              value={stats.employees} 
              prefix={<UserOutlined style={{ color: '#3b82f6' }} />} 
              styles={{ content: { color: '#1e293b', fontWeight: 700 } }} 
            />
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#10b981' }}><ArrowUpOutlined /> Thời gian thực</div>
          </Card>
        </Col>
        <Col span={8}>
          <Card variant="borderless" style={{ borderRadius: '12px' }} loading={loading}>
            <Statistic 
              title="Hợp đồng lao động" 
              value={stats.contracts} 
              prefix={<FileTextOutlined style={{ color: '#10b981' }} />} 
              styles={{ content: { color: '#1e293b', fontWeight: 700 } }} 
            />
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#64748b' }}>Cập Nhật Từ SupaBase</div>
          </Card>
        </Col>
        <Col span={8}>
          <Card variant="borderless" style={{ borderRadius: '12px' }} loading={loading}>
            <Statistic 
              title={`Quỹ lương tháng ${dayjs().format('MM/YYYY')}`} 
              value={stats.payroll} 
              formatter={(v) => `${new Intl.NumberFormat('vi-VN').format(v)}đ`} 
              prefix={<DollarOutlined style={{ color: '#eab308' }} />} 
              styles={{ content: { color: '#2563eb', fontWeight: 700 } }} 
            />
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#64748b' }}>Phân hệ Payroll</div>
          </Card>
        </Col>
      </Row>

      {/* BIỂU ĐỒ - SỬA TỪ WIDTH THÀNH SIZE CHO PROGRESS VÒNG TRÒN */}
      <Row gutter={24}>
        <Col span={12}>
          <Card variant="borderless" style={{ borderRadius: '12px', height: '100%' }} loading={loading} title="Mật độ phân bổ theo Phòng ban">
            <Space orientation="vertical" style={{ width: '100%' }} size="middle">
              {deptStats.length === 0 ? <span style={{ color: '#94a3b8' }}>Chưa có dữ liệu</span> : 
                deptStats.map((dept, index) => (
                  <div key={dept.name}>
                    <span style={{ fontSize: '13px', color: '#475569', fontWeight: 500 }}>{dept.name} - {dept.percentage}%</span>
                    <Progress percent={dept.percentage} status="active" strokeColor={progressColors[index % progressColors.length]} />
                  </div>
                ))
              }
            </Space>
          </Card>
        </Col>

        <Col span={12}>
          <Card variant="borderless" style={{ borderRadius: '12px' }} loading={loading} title={`Chỉ số Vận hành hôm nay (${dayjs().format('DD/MM/YYYY')})`}>
            <Row gutter={16} align="middle" justify="center" style={{ height: '180px', marginTop: '10px' }}>
              <Col span={8} style={{ textAlign: 'center' }}>
                <Progress type="circle" percent={attendanceStats.presentPct} size={90} strokeColor="#10b981" />
                <div style={{ marginTop: '12px', fontWeight: 600, color: '#475569' }}>Đúng giờ</div>
              </Col>
              <Col span={8} style={{ textAlign: 'center' }}>
                <Progress type="circle" percent={attendanceStats.latePct} size={90} strokeColor="#eab308" />
                <div style={{ marginTop: '12px', fontWeight: 600, color: '#475569' }}>Đi muộn</div>
              </Col>
              <Col span={8} style={{ textAlign: 'center' }}>
                <Progress type="circle" percent={attendanceStats.absentPct} size={90} strokeColor="#ef4444" />
                <div style={{ marginTop: '12px', fontWeight: 600, color: '#475569' }}>Vắng mặt</div>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

export default MainDashboard;