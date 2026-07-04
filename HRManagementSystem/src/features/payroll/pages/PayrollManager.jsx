import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Row, Col, Statistic, Space, Typography, App } from 'antd';
import { DollarOutlined, CalculatorOutlined, SyncOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import dayjs from 'dayjs';

const { Title } = Typography;

const PayrollManager = () => {
  const { message } = App.useApp(); 
  
  const [payrollData, setPayrollData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [summary, setSummary] = useState({ totalSalary: 0, count: 0 });

  const currentMonthStr = dayjs().format('YYYY-MM');
  const STANDARD_WORKING_DAYS = 26;

  const fetchPayrollData = async () => {
    setLoading(true);
    try {
      const { data: payrolls, error: payError } = await supabase
        .from('payroll')
        .select(`
          id,
          employee_id,
          payroll_month,
          base_salary,
          allowances,
          deductions,
          net_salary,
          status,
          profiles (
            full_name,
            email,
            department,
            position
          )
        `)
        .eq('payroll_month', currentMonthStr);

      if (payError) throw payError;

      const formattedPayrolls = payrolls || [];
      setPayrollData(formattedPayrolls);

      const sumSalary = formattedPayrolls.reduce((acc, curr) => acc + Number(curr.net_salary || 0), 0);
      setSummary({ totalSalary: sumSalary, count: formattedPayrolls.length });
    } catch (err) {
      message.error('Lỗi tải dữ liệu lương: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayrollData();
  }, []);

  const handleCalculatePayroll = async () => {
    setCalculating(true);
    const hideLoading = message.loading('Hệ thống đang quét Hợp đồng, Phúc lợi và Công thực tế...', 0);

    const startOfMonth = dayjs().startOf('month').format('YYYY-MM-DD');
    const endOfMonth = dayjs().endOf('month').format('YYYY-MM-DD');

    try {
      const { data: profiles, error: profError } = await supabase
        .from('profiles')
        .select('id, full_name, base_salary');
      if (profError) throw profError;

      const { data: attendanceLogs, error: attError } = await supabase
        .from('attendance')
        .select('employee_id, status')
        .gte('check_date', startOfMonth)
        .lte('check_date', endOfMonth);
      if (attError) throw attError;

      const { data: contracts } = await supabase
        .from('contracts')
        .select('employee_id, basic_salary')
        .eq('status', 'Active');

      const { data: promotions } = await supabase
        .from('promotions')
        .select('employee_id, new_salary, promotion_date')
        .gte('promotion_date', startOfMonth)
        .lte('promotion_date', endOfMonth)
        .order('promotion_date', { ascending: false });

      const { data: empBenefits } = await supabase
        .from('employee_benefits')
        .select(`
          employee_id,
          benefit_id,
          benefits (
            amount
          )
        `);

      for (const emp of profiles) {
        let finalBaseSalary = Number(emp.base_salary || 0);

        const activeContract = contracts?.find(c => c.employee_id === emp.id);
        if (activeContract) {
          finalBaseSalary = Number(activeContract.basic_salary);
        }

        const monthPromotion = promotions?.find((promotion) => promotion.employee_id === emp.id);
        if (monthPromotion) {
          finalBaseSalary = Number(monthPromotion.new_salary || finalBaseSalary);
        }

        const empLogs = attendanceLogs?.filter(log => log.employee_id === emp.id) || [];
        const actualWorkingDays = empLogs.filter(log => log.status === 'Present' || log.status === 'Late').length;
        const lateCount = empLogs.filter(log => log.status === 'Late').length;

        const dailyRate = finalBaseSalary / STANDARD_WORKING_DAYS;
        const earnedSalary = actualWorkingDays * dailyRate;

        const myBenefits = empBenefits?.filter(b => b.employee_id === emp.id) || [];
        const totalAllowances = myBenefits.reduce((sum, item) => sum + Number(item.benefits?.amount || 0), 0);

        const lateDeduction = lateCount * 50000;
        const totalDeductions = ((STANDARD_WORKING_DAYS - actualWorkingDays) * dailyRate) + lateDeduction;

        const netSalary = earnedSalary + totalAllowances - lateDeduction;

        const { error: upsertError } = await supabase
          .from('payroll')
          .upsert({
            employee_id: emp.id,             
            payroll_month: currentMonthStr, 
            base_salary: finalBaseSalary, 
            allowances: totalAllowances,   
            deductions: Math.round(totalDeductions), 
            net_salary: Math.round(Math.max(0, netSalary)),
            status: 'Calculated'
          }, { onConflict: 'employee_id, payroll_month' });

        if (upsertError) throw upsertError;
      }

      message.success('Hệ thống tính toán: Hợp đồng, Phúc lợi và Công thực tế hoàn tất thành công!');
      fetchPayrollData(); 

    } catch (err) {
      message.error('Thất bại khi liên kết tính lương: ' + err.message);
    } finally {
      hideLoading();
      setCalculating(false);
    }
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: ['profiles', 'full_name'], key: 'full_name', render: (text) => <b>{text}</b> },
    { 
      title: 'Phòng ban & Chức vụ', 
      key: 'dept_pos',
      render: (_, record) => (
        <span style={{ fontSize: '13px', color: '#475569' }}>
          {record.profiles?.department} - <i>{record.profiles?.position}</i>
        </span>
      )
    },
    { title: 'Lương cơ bản thực tế', dataIndex: 'base_salary', key: 'base_salary', render: (val) => `${new Intl.NumberFormat('vi-VN').format(val || 0)}đ` },
    { title: 'Tổng Phúc lợi (Áp dụng)', dataIndex: 'allowances', key: 'allowances', render: (val) => <span style={{ color: '#059669', fontWeight: 500 }}>+{new Intl.NumberFormat('vi-VN').format(val || 0)}đ</span> },
    { title: 'Tổng Khấu trừ', dataIndex: 'deductions', key: 'deductions', render: (val) => <span style={{ color: '#ef4444' }}>-{new Intl.NumberFormat('vi-VN').format(val || 0)}đ</span> },
    { title: 'Thực lĩnh thực tế (Net)', dataIndex: 'net_salary', key: 'net_salary', render: (val) => <b style={{ color: '#1d4ed8', fontSize: '15px' }}>{new Intl.NumberFormat('vi-VN').format(val || 0)}đ</b> }
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Row gutter={24}>
        <Col span={12}>
          <Card variant="borderless" style={{ borderRadius: '12px' }}>
            <Statistic 
              title="Tổng quỹ lương giải ngân thực tế (Net)" 
              value={summary.totalSalary} 
              formatter={(v) => `${new Intl.NumberFormat('vi-VN').format(v)}đ`} 
              prefix={<DollarOutlined style={{ color: '#10b981' }} />}
              styles={{ content: { color: '#10b981', fontWeight: 700 } }}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card variant="borderless" style={{ borderRadius: '12px' }}>
            <Statistic 
              title="Số phiếu lương đã đồng bộ hệ thống" 
              value={summary.count} 
              prefix={<CalculatorOutlined style={{ color: '#3b82f6' }} />}
              styles={{ content: { color: '#3b82f6', fontWeight: 700 } }}
            />
          </Card>
        </Col>
      </Row>

      <Card 
        variant="borderless" 
        style={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}
        title={<Title level={4} style={{ margin: 0 }}>💵 Kết toán Hệ thống Lương Toàn diện (AD-HRM03)</Title>}
        extra={
          <Button 
            type="primary" 
            icon={<SyncOutlined spin={calculating} />} 
            loading={calculating}
            onClick={handleCalculatePayroll}
            style={{ height: '40px', borderRadius: '8px', fontWeight: 600, backgroundColor: '#2563eb' }}
          >
            Đồng bộ & Tính lương tự động
          </Button>
        }
      >
        <Table columns={columns} dataSource={payrollData} rowKey="id" loading={loading} pagination={{ pageSize: 5 }} />
      </Card>
    </Space>
  );
};

export default PayrollManager;
