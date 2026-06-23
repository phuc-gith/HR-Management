import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Button, message, Space } from 'antd';
import { SettingOutlined, SaveOutlined } from '@ant-design/icons';
import { supabase } from '../../../services/supabaseClient';

const SystemConfigManager = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const { data } = await supabase.from('system_config').select('*');
      if (data) {
        const configMap = {};
        data.forEach(item => { configMap[item.key] = item.value; });
        form.setFieldsValue(configMap);
      }
    } catch (err) { message.error('Lỗi tải cấu hình: ' + err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSave = async (values) => {
    try {
      for (const [key, value] of Object.entries(values)) {
        await supabase.from('system_config').update({ value: value }).eq('key', key);
      }
      message.success('Đã lưu và đồng bộ toàn bộ tham số định biên hệ thống!');
    } catch (err) { message.error(err.message); }
  };

  return (
    <Card bordered={false} style={{ borderRadius: '12px' }} loading={loading} title={<span><SettingOutlined /> Cấu hình tham số mạng nội bộ (AD-HRM13)</span>}>
      <Form form={form} layout="vertical" onFinish={handleSave} style={{ maxWidth: '600px' }}>
        <Form.Item name="company_name" label="Tên thương hiệu / Tổ chức hiển thị Header">
          <Input size="large" />
        </Form.Item>
        <Form.Item name="allowed_ip" label="Dải IP Gateway văn phòng (Bắt buộc phục vụ Check-in)">
          <Input size="large" placeholder="Ví dụ: 192.168.1.1" />
        </Form.Item>
        <Button type="primary" htmlType="submit" icon={<SaveOutlined />} size="large" style={{ borderRadius: '8px' }}>Lưu cấu hình hệ thống</Button>
      </Form>
    </Card>
  );
};

export default SystemConfigManager;