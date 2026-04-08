import React, { useState, useEffect, useRef } from 'react';
import { Layout, Button, Input, Modal, Select, message, Progress, Card, Space, Tabs, Typography } from 'antd';
import { SettingOutlined, CopyOutlined, DeleteOutlined, PlayCircleOutlined, StopOutlined } from '@ant-design/icons';
import { useLLM } from './hooks/useLLM';
import type { ModelOption, FingerprintItem } from './types';

const { Header, Content } = Layout;
const { TextArea } = Input;
const { Title, Text } = Typography;

const MODELS: ModelOption[] = [
  { label: 'DeepSeek-V3', value: 'deepseek-ai/DeepSeek-V3', contextWindow: 64000 },
  { label: 'Qwen2.5-72B-Instruct', value: 'Qwen/Qwen2.5-72B-Instruct', contextWindow: 32000 },
  { label: 'Llama-3.1-70B-Instruct', value: 'meta-llama/Llama-3.1-70B-Instruct', contextWindow: 128000 },
  { label: 'Yi-Lightning', value: '01-ai/Yi-Lightning', contextWindow: 16000 },
];

const App: React.FC = () => {
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [proxyUrl, setProxyUrl] = useState('');
  const [selectedModel, setSelectedModel] = useState<string>(MODELS[0].value);
  
  const [inputText, setInputText] = useState('');
  const [results, setResults] = useState<FingerprintItem[]>([]);
  
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  const [isBatching, setIsBatching] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const { generate, loading } = useLLM();

  useEffect(() => {
    const savedKey = localStorage.getItem('apiKey');
    const savedProxy = localStorage.getItem('proxyUrl');
    const savedModel = localStorage.getItem('selectedModel');
    if (savedKey) setApiKey(savedKey);
    if (savedProxy) setProxyUrl(savedProxy);
    if (savedModel) setSelectedModel(savedModel);
  }, []);

  const handleSaveSettings = () => {
    localStorage.setItem('apiKey', apiKey);
    localStorage.setItem('proxyUrl', proxyUrl);
    localStorage.setItem('selectedModel', selectedModel);
    message.success('设置已保存');
    setSettingsVisible(false);
  };

  const handleCopyAll = () => {
    const allFingerprints = results.map(r => r.output).join('\n');
    navigator.clipboard.writeText(allFingerprints).then(() => {
      message.success('已复制所有指纹');
    });
  };

  const handleClearAll = () => {
    Modal.confirm({
      title: '确认清空',
      content: '确定要清空所有结果吗？',
      onOk: () => {
        setResults([]);
        message.success('已清空');
      },
    });
  };

  const fetchHtml = async (url: string): Promise<string> => {
    if (!proxyUrl) return url;
    try {
      const res = await fetch(`${proxyUrl}?url=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error('Proxy error');
      return await res.text();
    } catch (e) {
      console.error('Fetch failed', e);
      return url;
    }
  };

  const handleBatchGenerate = async () => {
    if (!apiKey) {
      message.error('请先在设置中配置 API Key');
      setSettingsVisible(true);
      return;
    }

    const lines = inputText.split('\n').map(l => l.trim()).filter(l => l);
    if (lines.length === 0) {
      message.warning('请输入 URL 或 HTML 内容');
      return;
    }

    setIsBatching(true);
    setBatchProgress({ current: 0, total: lines.length });
    abortControllerRef.current = new AbortController();

    const newResults: FingerprintItem[] = [];

    try {
      for (let i = 0; i < lines.length; i++) {
        if (abortControllerRef.current.signal.aborted) break;

        const line = lines[i];
        let contentToAnalyze = line;
        
        if (line.startsWith('http')) {
           contentToAnalyze = await fetchHtml(line);
        }

        try {
          const output = await generate(contentToAnalyze, abortControllerRef.current.signal);
          newResults.push({
            id: Date.now().toString() + i,
            input: line,
            output,
            timestamp: Date.now(),
          });
        } catch (e: any) {
          if (e.name !== 'AbortError') {
            message.error(`生成失败 (${i + 1}/${lines.length}): ${e.message}`);
          }
        }
        
        setBatchProgress({ current: i + 1, total: lines.length });
      }

      setResults(prev => [...newResults, ...prev]);
      if (!abortControllerRef.current.signal.aborted) {
        message.success('批量生成完成');
      }
    } finally {
      setIsBatching(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancelBatch = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      message.info('正在取消...');
    }
  };

  const currentModelInfo = MODELS.find(m => m.value === selectedModel) || MODELS[0];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#001529', padding: '0 24px' }}>
        <Title level={3} style={{ color: '#fff', margin: 0 }}>FOFA 指纹生成器</Title>
        <Button icon={<SettingOutlined />} onClick={() => setSettingsVisible(true)}>设置</Button>
      </Header>

      <Content style={{ padding: '24px' }}>
        <Card>
          <Tabs
            defaultActiveKey="generator"
            items={[
              {
                key: 'generator',
                label: '指纹生成',
                children: (
                  <Space direction="vertical" style={{ width: '100%' }} size="large">
                    <div>
                      <Text strong>输入 URL 或 HTML 片段（支持批量，每行一个）：</Text>
                      <TextArea
                        rows={6}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="http://example.com\n<div class=\"admin-panel\">..."
                        disabled={isBatching}
                      />
                    </div>
                    
                    {isBatching && (
                      <div>
                        <Progress 
                          percent={Math.round((batchProgress.current / batchProgress.total) * 100)} 
                          status="active"
                          format={() => `正在生成第 ${batchProgress.current} / 总计 ${batchProgress.total} 个`}
                        />
                        <Button danger icon={<StopOutlined />} onClick={handleCancelBatch} style={{ marginTop: 8 }}>
                          取消本次批量
                        </Button>
                      </div>
                    )}

                    <Button 
                      type="primary" 
                      icon={<PlayCircleOutlined />} 
                      onClick={handleBatchGenerate}
                      loading={loading && !isBatching}
                      disabled={isBatching}
                      size="large"
                    >
                      开始生成
                    </Button>
                  </Space>
                ),
              },
              {
                key: 'notebook',
                label: '记事本',
                children: (
                  <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Text strong>历史记录 ({results.length})</Text>
                      <Space>
                        <Button icon={<CopyOutlined />} onClick={handleCopyAll} disabled={results.length === 0}>复制全部</Button>
                        <Button icon={<DeleteOutlined />} onClick={handleClearAll} disabled={results.length === 0}>清空选中</Button>
                      </Space>
                    </div>
                    
                    <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                      {results.length === 0 ? (
                        <div style={{ textAlign: 'center', color: '#999', marginTop: 40 }}>暂无记录</div>
                      ) : (
                        results.map((item) => (
                          <Card key={item.id} size="small" style={{ marginBottom: 12 }}>
                            <div style={{ marginBottom: 8, color: '#666', fontSize: '12px' }}>
                              输入: {item.input.length > 50 ? item.input.substring(0, 50) + '...' : item.input}
                            </div>
                            <div style={{ background: '#f5f5f5', padding: 8, fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
                              {item.output}
                            </div>
                          </Card>
                        ))
                      )}
                    </div>
                  </Space>
                ),
              },
            ]}
          />
        </Card>
      </Content>

      <Modal
        title="设置"
        open={settingsVisible}
        onOk={handleSaveSettings}
        onCancel={() => setSettingsVisible(false)}
        width={600}
      >
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <Text strong>API Key (SiliconFlow)</Text>
            <Input.Password 
              value={apiKey} 
              onChange={(e) => setApiKey(e.target.value)} 
              placeholder="sk-..." 
              style={{ marginTop: 8 }}
            />
          </div>
          
          <div>
            <Text strong>模型选择</Text>
            <Select
              value={selectedModel}
              onChange={setSelectedModel}
              style={{ width: '100%', marginTop: 8 }}
              options={MODELS}
            />
            <div style={{ marginTop: 8, color: '#888', fontSize: '12px' }}>
              当前上下文窗口: <Text code>{currentModelInfo.contextWindow.toLocaleString()}</Text> tokens
            </div>
          </div>

          <div>
            <Text strong>代理地址 (可选)</Text>
            <Input 
              value={proxyUrl} 
              onChange={(e) => setProxyUrl(e.target.value)} 
              placeholder="http://localhost:8787" 
              style={{ marginTop: 8 }}
            />
            <div style={{ marginTop: 4, color: '#888', fontSize: '12px' }}>
              用于抓取目标页面，避免 CORS 限制。需配合本地 proxy-server.mjs 使用。
            </div>
          </div>
        </Space>
      </Modal>
    </Layout>
  );
};

export default App;
