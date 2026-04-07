import { useState } from 'react';
import { Button, Input, Modal, Select, Space, Tooltip, Typography } from 'antd';
import { useAppContext } from '../context/AppContext';
import {
  SILICONFLOW_MODELS,
  SILICONFLOW_MODEL_DEFAULT,
} from '../constants/siliconFlowModels';

const { Text } = Typography;

const NAV_ITEMS: Array<{ key: string; label: string; tooltip?: string }> = [
  { key: 'single', label: '单次输入' },
  { key: 'batch', label: '批量导入' },
  { key: 'feedback', label: '指纹迭代', tooltip: '请先在「单次输入」或「批量导入」结果中点击「再次生成」进入' },
  { key: 'notebook', label: '记事本' },
];

interface AppHeaderProps {
  activeKey: string;
  onNavChange: (key: string) => void;
}

export function AppHeader({ activeKey, onNavChange }: AppHeaderProps) {
  const { state, dispatch } = useAppContext();
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [proxyModalOpen, setProxyModalOpen] = useState(false);
  const [proxyInput, setProxyInput] = useState('');

  const selectedModel =
    state.userSettings.siliconFlowModel ?? SILICONFLOW_MODEL_DEFAULT;
  const hasApiKey = Boolean(state.userSettings.llmApiKey?.trim());
  const proxyBaseUrl = state.userSettings.proxyBaseUrl?.trim() ?? '';

  const openApiKeyModal = () => {
    setApiKeyInput('');
    setApiKeyModalOpen(true);
  };

  const saveApiKey = () => {
    dispatch({
      type: 'SET_USER_SETTINGS',
      payload: { llmApiKey: apiKeyInput.trim() || undefined },
    });
    setApiKeyModalOpen(false);
  };

  const openProxyModal = () => {
    setProxyInput(proxyBaseUrl);
    setProxyModalOpen(true);
  };

  const saveProxy = () => {
    dispatch({
      type: 'SET_USER_SETTINGS',
      payload: { proxyBaseUrl: proxyInput.trim() || undefined },
    });
    setProxyModalOpen(false);
  };

  return (
    <>
      <div className="app-header-left">
        <span className="app-header-logo">指纹生成工具</span>
        <span className="app-header-logo-en">Fingerprint Generator</span>
      </div>

      <nav className="app-header-nav">
        {NAV_ITEMS.map(({ key, label, tooltip }) => {
          const isActive = activeKey === key;
          const isFeedback = key === 'feedback';
          const content = (
            <button
              type="button"
              className={`app-header-nav-item ${isActive ? 'active' : ''} ${isFeedback ? 'disabled' : ''}`}
              onClick={() => !isFeedback && onNavChange(key)}
              disabled={isFeedback}
            >
              {label}
            </button>
          );
          return tooltip ? (
            <Tooltip key={key} title={tooltip}>
              <span>{content}</span>
            </Tooltip>
          ) : (
            <span key={key}>{content}</span>
          );
        })}
      </nav>

      <div className="app-header-right">
        <Space size="small" align="center">
          <Button size="small" onClick={openProxyModal} className="app-header-btn">
            {proxyBaseUrl ? '代理已设置' : '代理'}
          </Button>
          <Button size="small" onClick={openApiKeyModal} className="app-header-btn app-header-btn-primary">
            {hasApiKey ? 'API Key 已设置' : 'API Key'}
          </Button>
          <Space size={4} align="center">
            <Text type="secondary" style={{ fontSize: 12 }}>大模型</Text>
            <Select
              value={selectedModel}
              onChange={(value) => {
                dispatch({
                  type: 'SET_USER_SETTINGS',
                  payload: { siliconFlowModel: value },
                });
              }}
              options={SILICONFLOW_MODELS}
              style={{ minWidth: 160 }}
              placeholder="选择大模型"
              allowClear={false}
              size="small"
            />
          </Space>
        </Space>
      </div>

      <Modal
        title="硅基流动 API Key"
        open={apiKeyModalOpen}
        onOk={saveApiKey}
        onCancel={() => setApiKeyModalOpen(false)}
        okText="保存"
        cancelText="取消"
        destroyOnClose
      >
        <Space direction="vertical" style={{ width: '100%' }} size="small">
          <Text type="secondary">
            请填写您自己的硅基流动 API Key，仅保存在本机浏览器中，不会上传。本应用不会使用环境变量中的 Key，分发给他人使用时对方需自行填写，不会消耗您的 token。
          </Text>
          <Input.Password
            placeholder="sk-..."
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            allowClear
          />
          {hasApiKey && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              当前已设置 Key，输入新值可覆盖，留空则清除。
            </Text>
          )}
        </Space>
      </Modal>

      <Modal
        title="抓取代理地址"
        open={proxyModalOpen}
        onOk={saveProxy}
        onCancel={() => setProxyModalOpen(false)}
        okText="保存"
        cancelText="取消"
        destroyOnClose
      >
        <Space direction="vertical" style={{ width: '100%' }} size="small">
          <Text type="secondary">
            其他人使用时，在运行代理的机器上执行 <Text code>npm run proxy</Text>
            ，然后把本机 IP 和端口填到下方，例如：<Text code>http://192.168.1.100:8787</Text>。留空则直连目标（易受 CORS 限制）。
          </Text>
          <Input
            placeholder="http://192.168.1.100:8787"
            value={proxyInput}
            onChange={(e) => setProxyInput(e.target.value)}
            allowClear
          />
          {proxyBaseUrl && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              当前：<Text code>{proxyBaseUrl}</Text>，留空可清除。
            </Text>
          )}
        </Space>
      </Modal>
    </>
  );
}
