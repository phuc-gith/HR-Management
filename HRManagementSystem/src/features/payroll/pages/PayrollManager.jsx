import React, { useEffect, useState } from 'react';
import { Table, Card, Space, Button, Select, Tag, DatePicker, message } from 'antd';
import { DollarOutlined, CalculatorOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import dayjs from 'dayjs';

const PayrollManager = () => {
  const [payrollList, setPayrollList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(dayjs());
  const [calculating, setCalculating] = useState(false);

  // 1. Lấy dữ liệu bảng lương từ Supabase của tháng được chọn
  const fetchPayroll = async () => {
    setLoading(true);
    const monthStr = selectedMonth.format('YYYY-MM');
    try {
      const { data, error } = await supabase
        .from('payroll')
        .select(`
          *,
          profiles:employee_id (full_name, email, department)
        `)
        .eq('payroll_month', monthStr);

      if (error) throw error;
      setPayrollList(data || []);
    } catch (err) {
      message.error('Lỗi tải bảng lương: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => { await fetchPayroll(); };
    loadData();
  }, [selectedMonth]);

  // 2. LOGIC TỰ ĐỘNG HÓA TỐI CAO: Quét Đa Tầng (Hợp đồng + Chấm công + Phúc lợi)
  const handleCalculatePayroll = async () => {
    setCalculating(true);
    const monthStr = selectedMonth.format('YYYY-MM');
    const startOfMonth = selectedMonth.startOf('month').format('YYYY-MM-DD');
    const endOfMonth = selectedMonth.endOf('month').format('YYYY-MM-DD');

    try {
      // Tầng 1: Lấy danh sách hợp đồng còn hiệu lực để lấy Lương cơ bản
      const { data: contracts } = await supabase
        .from('contracts')
        .select('employee_id, basic_salary')
        .eq('status', 'Active');

      if (!contracts || contracts.length === 0) {
        message.warning('Không tìm thấy hợp đồng lao động nào còn hiệu lực để tính lương!');
        return;
      }

      // Tầng 2: Lấy dữ liệu chấm công đi muộn/vắng mặt của tháng này
      const { data: attendance } = await supabase
        .from('attendance')
        .gte('check_date', startOfMonth)
        .lte('check_date', endOfMonth);

      // Tầng 3: Lấy toàn bộ danh sách phúc lợi đã áp dụng cho từng nhân viên
      const { data: empBenefits } = await supabase
        .from('employee_benefits')
        .select(`
          employee_id,
          benefits:benefit_id (amount)
        `);

      // Tiến hành vòng lặp tính toán tự động dựa trên mối liên kết logic chéo
      for (const contract of contracts) {
        const empId = contract.employee_id;
        const basicSalary = parseFloat(contract.basic_salary);

        // A. Tính toán Khấu trừ từ dữ liệu Chấm công (AD-HRM02)
        const empLogs = attendance?.filter(a => a.employee_id === empId) || [];
        const lateCount = empLogs.filter(a => a.status === 'Late').length;
        const absentCount = empLogs.filter(a => a.status === 'Absent').length;
        
        // Quy chế phạt: Muộn trừ 100k, Vắng trừ 500k
        const deductions = (lateCount * 100000) + (absentCount * 500000);

        // B. TÍNH TOÁN PHÚC LỢI (AD-HRM07) - Cộng dồn toàn bộ gói trợ cấp mà người này được gán
        const myBenefits = empBenefits?.filter(b => b.employee_id === empId) || [];
        const totalAllowances = myBenefits.reduce((sum, item) => {
          return sum + parseFloat(item.benefits?.amount || 0);
        }, 0);

        // C. Tính lương thực lĩnh cuối cùng
        const netSalary = basicSalary + totalAllowances - deductions;

        // D. Kiểm tra và đồng bộ hóa ghi đè hoặc thêm mới vào Supabase
        const { data: existing } = await supabase
          .from('payroll')
          .select('id')
          .eq('employee_id', empId)
          .eq('payroll_month', monthStr)
          .maybeSingle();

        const payrollRecord = {
          employee_id: empId,
          payroll_month: monthStr,
          basic_salary: basicSalary,
          total_allowances: totalAllowances, // Đã cập nhật động theo chính sách phúc lợi
          attendance_deductions: deductions,
          net_salary: netSalary,
          status: 'Draft'
        };

        if (existing) {
          await supabase.from('payroll').update(payrollRecord).eq('id', existing.id);
        } else {
          await supabase.from('payroll').insert([payrollRecord]);
        }
      }

      message.success(`Hệ thống đã kết nối Phúc lợi & Chấm công để tính xong bảng lương tháng ${monthStr}!`);
      fetchPayroll();
    } catch (err) {
      message.error('Lỗi tính toán lương: ' + err.message);
    } finally {
      setCalculating(false);
    }
  };

  const handlePaySalary = async (id) => {
    try {
      const { error } = await supabase.from('payroll').update({ status: 'Paid' }).eq('id', id);
      if (error) throw error;
      message.success('Đã xác nhận giải ngân khoản lương này!');
      fetchPayroll();
    } catch (err) { message.error(err.message); }
  };

  const columns = [
    { title: 'Nhân sự', key: 'emp', render: (_, r) => <div><strong>{r.profiles?.full_name}</strong><br/><span style={{ fontSize: '12px', color: '#64748b' }}>{r.profiles?.email}</span></div> },
    { title: 'Phòng ban', key: 'dept', render: (_, r) => <Tag color="blue">{r.profiles?.department}</Tag> },
    { title: 'Lương cơ bản', dataIndex: 'basic_salary', key: 'basic', render: (val) => `${new Intl.NumberFormat('vi-VN').format(val)}đ` },
    { title: 'Tổng trợ cấp (Phúc lợi)', dataIndex: 'total_allowances', key: 'allowance', render: (val) => <span style={{ color: '#10b981', fontWeight: 600 }}>+{new Intl.NumberFormat('vi-VN').format(val)}đ</span> },
    { title: 'Khấu trừ đi muộn/vắng', dataIndex: 'attendance_deductions', key: 'deduct', render: (val) => <span style={{ color: '#ff4d4f' }}>-{new Intl.NumberFormat('vi-VN').format(val)}đ</span> },
    { title: 'Thực lĩnh', dataIndex: 'net_salary', key: 'net', render: (val) => <strong style={{ color: '#2563eb', fontSize: '15px' }}>{new Intl.NumberFormat('vi-VN').format(val)}đ</strong> },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'Paid' ? 'success' : 'orange'}>{status === 'Paid' ? 'Đã chi trả' : 'Bản nháp chờ duyệt'}</Tag>
      )
    },
    {
      title: 'Thao tác kế toán',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        record.status === 'Draft' ? (
          <Button type="primary" size="small" icon={<CheckCircleOutlined />} onClick={() => handlePaySalary(record.id)}>
            Thanh toán lương
          </Button>
        ) : (
          <span style={{ color: '#94a3b8', fontSize: '13px', fontStyle: 'italic' }}>Giao dịch hoàn tất</span>
        )
      ),
    },
  ];

  return (
    <Card 
      bordered={false}
      style={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}
      title={<span><DollarOutlined style={{ color: '#2563eb' }} /> Quản lý Lương thưởng & Thực lĩnh (AD-HRM03)</span>}
      extra={
        <Button type="primary" ghost icon={<CalculatorOutlined />} loading={calculating} onClick={handleCalculatePayroll} style={{ borderRadius: '8px', height: '40px' }}>
          Khởi tạo & Tính lương tự động
        </Button>
      }
    >
      <div style={{ marginBottom: 24 }}>
        <DatePicker picker="month" value={selectedMonth} onChange={date => date && setSelectedMonth(date)} format="Tháng MM / YYYY" style={{ height: '40px', borderRadius: '8px' }} allowClear={false} />
      </div>

      <Table columns={columns} dataSource={payrollList} rowKey="id" loading={loading} bordered={false} />
    </Card>
  );
};

export default PayrollManager;