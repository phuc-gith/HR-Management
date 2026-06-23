import React, { useState } from 'react';
import { Card, Button, Space, Radio, Alert, Typography } from 'antd';
import { FileExcelOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';
import { globalMessage } from '../../../components/Layout/AdminLayout'; // Gọi biến toàn cục
import dayjs from 'dayjs';

const { Title } = Typography;

const ReportManager = () => {
  const [exportType, setExportType] = useState('profiles');
  const [loading, setLoading] = useState(false);

  const handleExportData = async () => {
    setLoading(true);
    try {
      let dataToExport = [];
      let headers = [];
      let filename = '';

      if (exportType === 'profiles') {
        const { data } = await supabase.from('profiles').select('full_name, email, department, position, role');
        dataToExport = data || [];
        headers = ['Họ và Tên', 'Email', 'Phòng ban', 'Chức vụ', 'Quyền hạn'];
        filename = `Báo_cáo_nhân_sự_${dayjs().format('DD_MM_YYYY')}`;
      } else if (exportType === 'attendance') {
        const { data } = await supabase.from('attendance').select('employee_id, check_date, check_in, status');
        dataToExport = data || [];
        headers = ['ID Nhân viên', 'Ngày chấm công', 'Giờ Check-in', 'Trạng thái'];
        filename = `Báo_cáo_chấm_công_${dayjs().format('DD_MM_YYYY')}`;
      }

      if (dataToExport.length === 0) {
        if (globalMessage) globalMessage.warning('Không tìm thấy bản ghi nào trong Database để kết xuất!');
        setLoading(false);
        return;
      }

      const rows = dataToExport.map(item => Object.values(item).map(val => `"${val || ''}"`));
      const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (globalMessage) globalMessage.success('Kết xuất và đóng gói file dữ liệu thành công!');
    } catch (err) {
      if (globalMessage) {
        globalMessage.error('Lỗi khi truy vấn xuất file: ' + err.message);
      } else {
        console.error(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card 
      variant="borderless" 
      style={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.01)' }}
      title={<Title level={4} style={{ margin: 0 }}>📊 Trung tâm Kết xuất Báo cáo Hệ thống (AD-HRM12)</Title>}
    >
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <Alert 
          message="Hướng dẫn vận hành" 
          description="Dữ liệu trích xuất được đồng bộ trực tiếp từ Database PostgreSQL của Supabase. Tệp tải về định dạng CSV được cấu hình mã hóa ký tự UTF-8 giúp hiển thị trọn vẹn ký tự tiếng Việt có dấu trên Microsoft Excel."
          type="info" 
          showIcon 
        />

        <div>
          <div style={{ marginBottom: '12px', fontWeight: 600, color: '#475569' }}>Chọn loại dữ liệu chiến lược cần xuất:</div>
          <Radio.Group 
            value={exportType} 
            onChange={(e) => setExportType(e.target.value)}
            optionType="button"
            buttonStyle="solid"
          >
            <Radio.Button value="profiles" style={{ padding: '0 20px', height: '40px', lineHeight: '38px' }}>
              🧑‍💼 Danh sách Nhân sự Toàn công ty
            </Radio.Button>
            <Radio.Button value="attendance" style={{ padding: '0 20px', height: '40px', lineHeight: '38px' }}>
              📅 Lịch sử Điểm danh & Chấm công
            </Radio.Button>
          </Radio.Group>
        </div>

        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '20px' }}>
          <Button
            type="primary"
            icon={<FileExcelOutlined />}
            loading={loading}
            onClick={handleExportData}
            style={{
              height: '45px',
              borderRadius: '8px',
              backgroundColor: '#10b981',
              borderColor: '#10b981',
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(16,185,129,0.2)'
            }}
          >
            Tải File Báo Cáo (.CSV / Excel)
          </Button>
        </div>
      </Space>
    </Card>
  );
};

export default ReportManager;