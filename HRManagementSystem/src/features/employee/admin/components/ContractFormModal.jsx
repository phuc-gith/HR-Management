import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, DatePicker, InputNumber, Row, Col } from 'antd';
import dayjs from 'dayjs';

const ContractFormModal = ({ open, onCancel, onSave, editingContract, employees, loading }) => {
  const [form] = Form.useForm();
  const contractType = Form.useWatch('contract_type', form);
  const requiresDuration = contractType && contractType !== 'Hợp đồng vô thời hạn';

  useEffect(() => {
    if (open) {
      if (editingContract) {
        form.setFieldsValue({
          ...editingContract,
          contract_dates: editingContract.end_date
            ? [dayjs(editingContract.start_date), dayjs(editingContract.end_date)]
            : undefined,
        });
      } else {
        form.resetFields();
      }
    }
  }, [editingContract, open, form]);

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

  const handleSubmit = () => {
    form.validateFields()
      .then((values) => {
        const [startDate, endDate] = values.contract_dates || [];
        const formattedValues = {
          ...values,
          start_date: startDate ? startDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
          end_date: endDate ? endDate.format('YYYY-MM-DD') : null,
        };
        delete formattedValues.contract_dates;
        onSave(formattedValues);
      })
      .catch((err) => console.log('Validate Failed:', err));
  };

  return (
    <Modal
      open={open}
      title={editingContract ? "Cập nhật Hợp đồng lao động" : "Ký kết Hợp đồng mới"}
      okText={editingContract ? "Cập nhật" : "Ký kết"}
      cancelText="Hủy bỏ"
      confirmLoading={loading}
      onCancel={onCancel}
      onOk={handleSubmit}
      width={650}
      destroyOnClose
    >
      <Form form={form} layout="vertical" name="contract_form" style={{ marginTop: '20px' }}>
        <Row gút={[16, 16]}>
          <Col span={12}>
            <Form.Item
              name="employee_id"
              label="Chọn Nhân viên"
              rules={[{ required: true, message: 'Vui lòng chọn nhân sự!' }]}
            >
              <Select placeholder="Chọn nhân sự ký HĐ" size="large" disabled={!!editingContract}>
                {employees.map(emp => (
                  <Select.Option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.email})
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="contract_number"
              label="Số Hợp đồng"
              rules={[{ required: true, message: 'Vui lòng nhập số hợp đồng!' }]}
            >
              <Input placeholder="Ví dụ: HĐLD-2026/001" size="large" />
            </Form.Item>
          </Col>
        </Row>

        <Row gút={[16, 16]}>
          <Col span={12}>
            <Form.Item
              name="contract_type"
              label="Loại Hợp đồng"
              rules={[{ required: true, message: 'Vui lòng chọn loại HĐ!' }]}
            >
              <Select placeholder="Chọn loại hình" size="large">
                <Select.Option value="Hợp đồng thử việc">Hợp đồng thử việc</Select.Option>
                <Select.Option value="Hợp đồng có thời hạn">Hợp đồng có thời hạn</Select.Option>
                <Select.Option value="Hợp đồng vô thời hạn">Hợp đồng vô thời hạn</Select.Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="basic_salary"
              label="Mức lương cơ bản (VND)"
              rules={[{ required: true, message: 'Vui lòng nhập lương cơ bản!' }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                placeholder="Ví dụ: 15000000"
                size="large"
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
              />
            </Form.Item>
          </Col>
        </Row>

        {requiresDuration && (
          <Form.Item
            name="contract_dates"
            label="Thời gian hợp đồng"
            rules={[{ validator: validateContractDates }]}
          >
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              size="large"
              format="YYYY/MM/DD"
              placeholder={['Ngày bắt đầu', 'Ngày kết thúc']}
            />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};

export default ContractFormModal;
