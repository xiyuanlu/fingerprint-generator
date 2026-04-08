import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, Typography, Space } from 'antd';
import { AVAILABLE_MODELS } from '../utils/constants';
import { storage } from '../utils/storage';

const { Text } = Typography;

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onSettingsChange: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ visible, onClose, onSettingsChange }) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (visible) {
      form.setFieldsValue({
        apiKey: storage.getApiKey(),
        proxyUrl: storage.getProxyUrl(),
        model: storage.getModel(),
      });
    }
  }, [visible, form]);

  const handleOk = () => {
    form.validateFields().then((values) => {
      storage.setApiKey(values.apiKey);
      storage.setProxyUrl(values.proxyUrl);
      storage.setModel(values.model);
      onSettingsChange();
      onClose();
    });
  };

  const selectedModel = Form.useWatch('model', form);
  const currentModelInfo = AVAILABLE_MODELS.find(m => m.value === selectedModel);

  return (
    <Modal
      title="设置"
      open={visible}
      onOk={handleOk}
      onCancel={onClose}
      okText="保存"
      cancelText="取消"
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          apiKey: '',
          proxyUrl: '',
          model: 'deepseek-ai/DeepSeek-V3',
        }}
      >
        <Form.Item
          label="SiliconFlow API Key"
          name="apiKey"
          rules={[{ required: true, message: '请输入 API Key' }]}
        >
          <Input.Password placeholder="sk-..." />
        </Form.Item>

        <Form.Item
          label="模型选择"
          name="model"
        >
          <Select>
            {AVAILABLE_MODELS.map(m => (
              <Select.Option key={m.value} value={m.value}>
                {m.label}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
        
        {currentModelInfo && (
          <div style={{ marginBottom: 16, color: '#888' }}>
            <Text type="secondary">上下文窗口: {currentModelInfo.context.toLocaleString()} tokens</Text>
          </div>
        )}

        <Form.Item
          label="代理地址 (可选)"
          name="proxyUrl"
          tooltip="用于抓取目标页面，解决跨域问题"
        >
          <Input placeholder="http://localhost:8787" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
