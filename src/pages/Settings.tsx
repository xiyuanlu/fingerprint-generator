import React, { useState, useEffect } from 'react';
import { Card, Input, Select, Typography, Space } from 'antd';
import { KeyOutlined, ApiOutlined, RobotOutlined } from '@ant-design/icons';

const { Option } = Select;
const { Title, Text } = Typography;

const MODELS = [
  { id: 'deepseek-ai/DeepSeek-V3', name: 'DeepSeek-V3', context: 64000 },
  { id: 'Qwen/Qwen2.5-72B-Instruct', name: 'Qwen2.5-72B', context: 131072 },
  { id: 'THUDM/glm-4-9b-chat', name: 'GLM-4-9B', context: 128000 },
  { id: '01-ai/Yi-1.5-34B-Chat', name: 'Yi-1.5-34B', context: 16000 },
];

const Settings: React.FC = () => {
  const [apiKey, setApiKey] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [proxyUrl, setProxyUrl] = useState('');
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);

  useEffect(() => {
    setApiKey(localStorage.getItem('fingerprint-generator-apikey') || '');
    setEndpoint(localStorage.getItem('fingerprint-generator-endpoint') || '');
    setProxyUrl(localStorage.getItem('fingerprint-generator-proxy') || '');
    const savedModel = localStorage.getItem('fingerprint-generator-model');
    if (savedModel) {
      setSelectedModel(savedModel);
    }
  }, []);

  const handleSaveApiKey = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setApiKey(val);
    localStorage.setItem('fingerprint-generator-apikey', val);
  };

  const handleSaveEndpoint = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setEndpoint(val);
    localStorage.setItem('fingerprint-generator-endpoint', val);
  };

  const handleSaveProxy = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setProxyUrl(val);
    localStorage.setItem('fingerprint-generator-proxy', val);
  };

  const handleModelChange = (value: string) => {
    setSelectedModel(value);
    localStorage.setItem('fingerprint-generator-model', value);
  };

  const currentModelInfo = MODELS.find(m => m.id === selectedModel);

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px' }}>
      <Title level={2}>设置</Title>
      
      <Card title={<Space><KeyOutlined />API 配置</Space>} style={{ marginBottom: 16 }}>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <Text strong>API Key</Text>
            <Input.Password 
              placeholder="请输入 SiliconFlow API Key" 
              value={apiKey} 
              onChange={handleSaveApiKey} 
              style={{ marginTop: 8 }}
            />
          </div>
          <div>
            <Text strong>API Endpoint</Text>
            <Input 
              placeholder="默认: https://api.siliconflow.cn/v1/chat/completions" 
              value={endpoint} 
              onChange={handleSaveEndpoint} 
              style={{ marginTop: 8 }}
            />
          </div>
        </Space>
      </Card>

      <Card title={<Space><RobotOutlined />模型选择</Space>} style={{ marginBottom: 16 }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <div>
            <Text strong>当前模型</Text>
            <Select 
              style={{ width: '100%', marginTop: 8 }} 
              value={selectedModel} 
              onChange={handleModelChange}
            >
              {MODELS.map(model => (
                <Option key={model.id} value={model.id}>
                  {model.name}
                </Option>
              ))}
            </Select>
          </div>
          {currentModelInfo && (
            <div>
              <Text type="secondary">上下文窗口: {currentModelInfo.context.toLocaleString()} tokens</Text>
            </div>
          )}
        </Space>
      </Card>

      <Card title={<Space><ApiOutlined />代理设置</Space>}>
        <div>
          <Text strong>代理地址</Text>
          <Input 
            placeholder="例如: http://localhost:8787" 
            value={proxyUrl} 
            onChange={handleSaveProxy} 
            style={{ marginTop: 8 }}
          />
          <div style={{ marginTop: 8 }}>
            <Text type="secondary">用于抓取目标页面以解决 CORS 问题。请确保本地已运行 npm run proxy。</Text>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Settings;