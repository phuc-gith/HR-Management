import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '../../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const { profile } = await login(values.email, values.password);
      message.success('Đăng nhập hệ thống thành công!');
      navigate(profile?.role === 'Admin' ? '/' : '/employee/portal', { replace: true });
    } catch (error) {
      message.error('Tài khoản hoặc mật khẩu không chính xác: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f0f2f5' }}>
      <Card title={<h2 style={{ textAlign: 'center', margin: 0 }}>HRM SYSTEM LOGIN</h2>} style={{ width: 400, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
        <Form name="login_form" onFinish={onFinish} layout="vertical">
          <Form.Item
            name="email"
            label="Email nhân viên"
            rules={[{ required: true, type: 'email', message: 'Vui lòng nhập đúng định dạng Email!' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="example@company.com" size="large" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="••••••••" size="large" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block size="large" style={{ marginTop: '12px' }}>
              Đăng nhập
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default Login;
