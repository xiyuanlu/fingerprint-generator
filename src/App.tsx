import React, { useState, useEffect, useRef } from 'react';
import { Layout, Input, Button, Card, List, Progress, Select, Space, Typography, message, Divider, Tooltip, Tag, App } from 'antd';
import { CopyOutlined, DeleteOutlined, ApiOutlined, SettingOutlined, StopOutlined, ThunderboltOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useLLM } from './hooks/useLLM';
import { AVAILABLE_MODELS, Fingerprint, Model } from './types';

const { Header, Content, Footer } = Layout;
const { TextArea } = Input;
const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const MainApp: React.FC = () => {
  const { message } = App.useApp();
  const { generate, loading: llmLoading, error: llmError } = useLLM();

  // Settings State
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('fingerprint_api_key') || '');
  const [proxyUrl, setProxyUrl] = useState<string>(() => localStorage.getItem('fingerprint_proxy_url') || '');
  const [selectedModelId, setSelectedModelId] = useState<string>(() => localStorage.getItem('fingerprint_model') || AVAILABLE_MODELS[0].id);
  
  // Input & Output State
  const [inputText, setInputText] = useState<string>('');
  const [results, setResults] = useState<Fingerprint[]>([]);
  
  // Batch Processing State
  const [isBatching, setIsBatching] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const abortControllerRef = useRef<AbortController | null>(null);

  // Persist Settings
  useEffect(() => {
    localStorage.setItem('fingerprint_api_key', apiKey);
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem('fingerprint_proxy_url', proxyUrl);
  }, [proxyUrl]);

  useEffect(() => {
    localStorage.setItem('fingerprint_model', selectedModelId);
  }, [selectedModelId]);

  const currentModel = AVAILABLE_MODELS.find(m => m.id === selectedModelId) || AVAILABLE_MODELS[0];

  // Helper: Fetch content (HTML) via proxy or directly
  const fetchSourceContent = async (url: string): Promise<string> => {
    if (!url.startsWith('http')) return url; // Assume it's already HTML content

    let fetchUrl = url;
    if (proxyUrl) {
      // Simple proxy logic: append ?url=...
      // Ensure proxyUrl doesn't have trailing slash issues
      const baseUrl = proxyUrl.replace(/\/$/, '');
      fetchUrl = `${baseUrl}?url=${encodeURIComponent(url)}`;
    }

    try {
      const res = await fetch(fetchUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      console.error("Fetch failed:", e);
      throw new Error(`无法抓取页面: ${url}。请检查代理设置或直接输入 HTML。`);
    }
  };

  const handleGenerate = async () => {
    if (!apiKey.trim()) {
      message.error('请先在右上角设置 API Key');
      return;
    }
    if (!inputText.trim()) {
      message.warning('请输入 URL 或 HTML 内容');
      return;
    }

    const lines = inputText.split('\n').map(l => l.trim()).filter(l => l);
    const isBatch = lines.length > 1;

    if (isBatch) {
      handleBatchGenerate(lines);
    } else {
      handleSingleGenerate(lines[0]);
    }
  };

  const handleSingleGenerate = async (content: string) => {
    try {
      let promptContent = content;
      if (content.startsWith('http')) {
        promptContent = await fetchSourceContent(content);
      }

      const endpoint = import.meta.env.VITE_SILICONFLOW_ENDPOINT;
      const query = await generate(promptContent, { apiKey, endpoint, model: selectedModelId });

      const newFp: Fingerprint = {
        id: Date.now().toString(),
        query: query.trim(),
        source: content,
        timestamp: Date.now(),
      };
      setResults([newFp, ...results]);
      message.success('指纹生成成功');
    } catch (e: any) {
      if (e.message !== '用户取消操作') {
        message.error(e.message || '生成失败');
      }
    }
  };

  const handleBatchGenerate = async (lines: string[]) => {
    setIsBatching(true);
    setBatchProgress({ current: 0, total: lines.length });
    abortControllerRef.current = new AbortController();
    
    const newResults: Fingerprint[] = [];

    for (let i = 0; i < lines.length; i++) {
      if (abortControllerRef.current.signal.aborted) {
        message.info('已取消批量生成');
        break;
      }

      const line = lines[i];
      try {
        let promptContent = line;
        if (line.startsWith('http')) {
           try {
             promptContent = await fetchSourceContent(line);
           } catch (err: any) {
             message.error(`[${i+1}/${lines.length}] ${err.message}`);
             continue; // Skip this item or add error result? Let's skip for now.
           }
        }

        const endpoint = import.meta.env.VITE_SILICONFLOW_ENDPOINT;
        const query = await generate(promptContent, { apiKey, endpoint, model: selectedModelId }, abortControllerRef.current.signal);
        
        newResults.push({
          id: `${Date.now()}-${i}`,
          query: query.trim(),
          source: line,
          timestamp: Date.now(),
        });

        setBatchProgress({ current: i + 1, total: lines.length });
      } catch (e: any) {
        if (e.message === '用户取消操作') break;
        console.error(e);
      }
    }

    setResults([...newResults, ...results]);
    setIsBatching(false);
    abortControllerRef.current = null;
    if (!abortControllerRef.current?.signal.aborted) {
        message.success(`批量生成完成，共 ${newResults.length} 个`);
    }
  };

  const handleCancelBatch = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsBatching(false);
    }
  };

  const handleCopyAll = () => {
    if (results.length === 0) {
      message.warning('没有可复制的指纹');
      return;
    }
    const text = results.map(r => r.query).join('\n');
    navigator.clipboard.writeText(text).then(() => {
      message.success('已复制所有指纹到剪贴板');
    });
  };

  const handleClearAll = () => {
    setResults([]);
    message.success('已清空所有结果');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#001529', padding: '0 24px' }}>
        <div style={{ color: 'white', fontSize: '20px', fontWeight: 'bold' }}>
          <ThunderboltOutlined style={{ marginRight: 8 }} />
          FOFA 指纹生成器
        </div>
        <Space size="middle">
          {/* Model Selector (Issue #16) */}
          <div style={{ display: 'flex', alignItems: 'center', color: 'rgba(255,255,255,0.85)' }}>
            <Text style={{ color: 'rgba(255,255,255,0.65)', marginRight: 8 }}>模型:</Text>
            <Select
              value={selectedModelId}
              onChange={setSelectedModelId}
              style={{ width: 220 }}
              size="small"
            >
              {AVAILABLE_MODELS.map(model => (
                <Option key={model.id} value={model.id}>
                  <div>
                    <div>{model.name}</div>
                    <div style={{ fontSize: '10px', color: '#888' }}>窗口: {model.contextWindow}</div>
                  </div>
                </Option>
              ))}
            </Select>
          </div>

          {/* API Key Input */}
          <Input.Password
            placeholder="API Key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            style={{ width: 180 }}
            size="small"
          />
          
          {/* Proxy Input */}
          <Input
            placeholder="代理地址 (可选)"
            value={proxyUrl}
            onChange={(e) => setProxyUrl(e.target.value)}
            prefix={<ApiOutlined />}
            style={{ width: 180 }}
            size="small"
          />
        </Space>
      </Header>

      <Content style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        
        {/* Input Section */}
        <Card title="输入目标" style={{ marginBottom: 24 }}>
          <TextArea
            rows={6}
            placeholder="请输入目标 URL（每行一个）或 HTML 片段..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isBatching}
          />
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary">
              支持批量输入，每行一个 URL。若为 URL，将通过代理抓取 HTML。
            </Text>
            <Space>
              {isBatching && (
                <Button danger icon={<StopOutlined />} onClick={handleCancelBatch}>
                  取消批量
                </Button>
              )}
              <Button 
                type="primary" 
                icon={<ThunderboltOutlined />} 
                onClick={handleGenerate}
                loading={llmLoading || isBatching}
                disabled={isBatching}
              >
                {isBatching ? '生成中...' : '生成指纹'}
              </Button>
            </Space>
          </div>

          {/* Progress Bar (Issue #17) */}
          {isBatching && (
            <div style={{ marginTop: 16 }}>
              <Progress 
                percent={Math.round((batchProgress.current / batchProgress.total) * 100)} 
                status="active"
                format={() => `正在生成第 ${batchProgress.current} / 总计 ${batchProgress.total} 个`}
              />
            </div>
          )}
        </Card>

        {/* Results Section */}
        <Card 
          title="生成结果" 
          extra={
            <Space>
              <Button size="small" icon={<CopyOutlined />} onClick={handleCopyAll} disabled={results.length === 0}>
                复制全部
              </Button>
              <Button size="small" danger icon={<DeleteOutlined />} onClick={handleClearAll} disabled={results.length === 0}>
                清空选中
              </Button>
            </Space>
          }
        >
          {results.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
              暂无结果，请在上方输入并生成
            </div>
          ) : (
            <List
              dataSource={results}
              renderItem={(item) => (
                <List.Item style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      来源: {item.source.length > 50 ? item.source.substring(0, 50) + '...' : item.source}
                    </Text>
                    <Tag color="blue">{currentModel.name}</Tag>
                  </div>
                  <Input.TextArea
                    value={item.query}
                    rows={2}
                    readOnly
                    style={{ backgroundColor: '#f5f5f5', cursor: 'pointer' }}
                    onClick={(e) => {
                      (e.target as HTMLTextAreaElement).select();
                      document.execCommand('copy');
                      message.success('已复制');
                    }}
                  />
                </List.Item>
              )}
            />
          )}
        </Card>
      </Content>
      
      <Footer style={{ textAlign: 'center' }}>
        Fingerprint Generator ©{new Date().getFullYear()} Created by FOFA Community
      </Footer>
    </Layout>
  );
};

export default () => (
  <App>
    <MainApp />
  </App>
);