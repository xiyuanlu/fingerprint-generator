import React, { useState, useEffect, useCallback } from 'react';
import { Layout, Button, Input, Card, message, Tabs, Space, Table, Progress, Tag, Popconfirm, Divider } from 'antd';
import { SettingOutlined, CopyOutlined, DeleteOutlined, PlayCircleOutlined, StopOutlined } from '@ant-design/icons';
import { useLLM } from './hooks/useLLM';
import { SettingsModal } from './components/SettingsModal';
import { storage } from './utils/storage';
import { AVAILABLE_MODELS } from './utils/constants';
import type { ColumnsType } from 'antd/es/table';

const { Header, Content, Footer } = Layout;
const { TextArea } = Input;

interface FingerprintItem {
  id: string;
  input: string;
  result: string;
  timestamp: number;
}

const SYSTEM_PROMPT = `
你是一个资深的网络安全专家和 FOFA 资产测绘工程师。
你的任务是根据提供的 HTML 内容或 URL 特征，提取高辨识度、低误报的 FOFA 查询语法指纹。

要求：
1. 优先提取 icon_hash、title 中的独特关键词、特定的 script 路径或 header 特征。
2. 输出格式必须严格为 FOFA 语法，例如：title="xxx" || body="xxx"。
3. 如果输入是 URL，尝试推断可能的路径特征。
4. 仅输出 FOFA 语句，不要包含任何解释性文字。
`;

const App: React.FC = () => {
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [inputText, setInputText] = useState('');
  const [notebook, setNotebook] = useState<FingerprintItem[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  
  // Batch processing state
  const [isBatching, setIsBatching] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  
  // Settings state
  const [apiKey, setApiKey] = useState('');
  const [proxyUrl, setProxyUrl] = useState('');
  const [model, setModel] = useState('');

  const llm = useLLM({ 
    apiKey, 
    model, 
    systemPrompt: SYSTEM_PROMPT 
  });

  // Load settings and notebook on mount
  useEffect(() => {
    loadSettings();
    setNotebook(storage.getNotebook());
  }, []);

  const loadSettings = () => {
    setApiKey(storage.getApiKey());
    setProxyUrl(storage.getProxyUrl());
    setModel(storage.getModel());
  };

  const handleFetchContent = async (target: string): Promise<string> => {
    if (target.startsWith('http')) {
      if (!proxyUrl) {
        message.warning('未配置代理，无法抓取 URL，将直接使用 URL 作为特征');
        return `Target URL: ${target}`;
      }
      try {
        const res = await fetch(`${proxyUrl}/?url=${encodeURIComponent(target)}`);
        if (!res.ok) throw new Error('Proxy fetch failed');
        return await res.text();
      } catch (e) {
        message.error(`抓取失败: ${target}`);
        return `Target URL (Fetch Failed): ${target}`;
      }
    }
    return target;
  };

  const addToNotebook = (input: string, result: string) => {
    const newItem: FingerprintItem = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      input,
      result,
      timestamp: Date.now(),
    };
    const newNotebook = [newItem, ...notebook];
    setNotebook(newNotebook);
    storage.setNotebook(newNotebook);
  };

  const handleBatchGenerate = async () => {
    if (!apiKey) {
      message.error('请先在设置中配置 API Key');
      setSettingsVisible(true);
      return;
    }
    if (!inputText.trim()) return;

    const lines = inputText.split('\n').filter(line => line.trim());
    if (lines.length === 0) return;

    setIsBatching(true);
    setBatchProgress({ current: 0, total: lines.length });
    setSelectedRowKeys([]);

    try {
      for (let i = 0; i < lines.length; i++) {
        if (!isBatching) break; // Check for cancellation

        const line = lines[i].trim();
        setBatchProgress({ current: i + 1, total: lines.length });

        try {
          const content = await handleFetchContent(line);
          const result = await llm.generate(content);
          addToNotebook(line, result);
        } catch (err) {
          console.error(err);
          addToNotebook(line, '生成失败');
        }
      }
      message.success('批量生成完成');
    } catch (e) {
      message.error('批量生成中断');
    } finally {
      setIsBatching(false);
      setBatchProgress({ current: 0, total: 0 });
    }
  };

  const handleCancelBatch = () => {
    setIsBatching(false);
    llm.cancel();
    message.info('正在取消...');
  };

  const handleCopyAll = () => {
    const allResults = notebook.map(item => item.result).join('\n');
    navigator.clipboard.writeText(allResults).then(() => {
      message.success('已复制所有指纹');
    });
  };

  const handleDeleteSelected = () => {
    const newNotebook = notebook.filter(item => !selectedRowKeys.includes(item.id));
    setNotebook(newNotebook);
    storage.setNotebook(newNotebook);
    setSelectedRowKeys([]);
    message.success('已删除选中项');
  };

  const columns: ColumnsType<FingerprintItem> = [
    {
      title: '输入 / URL',
      dataIndex: 'input',
      key: 'input',
      width: '30%',
      ellipsis: true,
    },
    {
      title: 'FOFA 指纹',
      dataIndex: 'result',
      key: 'result',
      render: (text) => (
        <Tag color="blue" style={{ fontFamily: 'monospace', whiteSpace: 'normal' }}>
          {text}
        </Tag>
      ),
    },
    {
      title: '时间',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 150,
      render: (ts) => new Date(ts).toLocaleString(),
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys);
    },
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#001529' }}>
        <div style={{ color: 'white', fontSize: '1.2rem', fontWeight: 'bold' }}>
          Fingerprint Generator
        </div>
        <Button 
          icon={<SettingOutlined />} 
          onClick={() => setSettingsVisible(true)}
        >
          设置
        </Button>
      </Header>
      <Content style={{ padding: '24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Tabs
            defaultActiveKey="generate"
            items={[
              {
                key: 'generate',
                label: '指纹生成',
                children: (
                  <Space direction="vertical" style={{ width: '100%' }} size="large">
                    <Card title="输入目标" extra={
                      <Space>
                        {isBatching && (
                          <Button danger icon={<StopOutlined />} onClick={handleCancelBatch}>
                            取消本次批量
                          </Button>
                        )}
                        <Button 
                          type="primary" 
                          icon={<PlayCircleOutlined />} 
                          onClick={handleBatchGenerate}
                          loading={llm.loading && !isBatching}
                          disabled={isBatching}
                        >
                          开始生成
                        </Button>
                      </Space>
                    }>
                      <TextArea 
                        rows={6} 
                        placeholder="输入 URL 或 HTML 片段，支持多行批量输入（每行一个目标）" 
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        disabled={isBatching}
                      />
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
                  </Space>
                ),
              },
              {
                key: 'notebook',
                label: '记事本',
                children: (
                  <Card 
                    title="生成结果" 
                    extra={
                      <Space>
                        <Button 
                          icon={<CopyOutlined />} 
                          onClick={handleCopyAll}
                          disabled={notebook.length === 0}
                        >
                          复制全部
                        </Button>
                        <Popconfirm 
                          title="确定清空选中项吗?" 
                          onConfirm={handleDeleteSelected}
                          disabled={selectedRowKeys.length === 0}
                        >
                          <Button 
                            danger 
                            icon={<DeleteOutlined />} 
                            disabled={selectedRowKeys.length === 0}
                          >
                            清空选中
                          </Button>
                        </Popconfirm>
                      </Space>
                    }
                  >
                    <Table 
                      rowSelection={rowSelection}
                      columns={columns} 
                      dataSource={notebook} 
                      rowKey="id"
                      pagination={{ pageSize: 10 }}
                    />
                  </Card>
                ),
              },
            ]}
          />
        </div>
      </Content>
      <Footer style={{ textAlign: 'center' }}>
        Fingerprint Generator ©2024 Created for FOFA
      </Footer>
      <SettingsModal 
        visible={settingsVisible} 
        onClose={() => setSettingsVisible(false)} 
        onSettingsChange={loadSettings}
      />
    </Layout>
  );
};

export default App;
