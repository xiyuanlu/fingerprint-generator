import React, { useState, useRef } from 'react';
import { Card, Button, Input, Space, message, Progress, List, Tag, Popconfirm, Alert } from 'antd';
import { PlayCircleOutlined, CopyOutlined, DeleteOutlined, StopOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useLLM } from '../hooks/useLLM';

const { TextArea } = Input;

interface FingerprintItem {
  id: string;
  input: string;
  result: string;
  timestamp: number;
}

const Generate: React.FC = () => {
  const [input, setInput] = useState('');
  const [results, setResults] = useState<FingerprintItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBatch, setIsBatch] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  
  const { generate, isLoading, error } = useLLM();
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleGenerate = async () => {
    if (!input.trim()) {
      message.warning('请输入 URL 或 HTML 内容');
      return;
    }

    const inputs = input.split('\n').filter(line => line.trim());
    
    if (inputs.length > 1) {
      setIsBatch(true);
      setProgress({ current: 0, total: inputs.length });
      setResults([]);
      setSelectedIds(new Set());
      
      abortControllerRef.current = new AbortController();
      
      const newResults: FingerprintItem[] = [];

      for (let i = 0; i < inputs.length; i++) {
        if (abortControllerRef.current.signal.aborted) break;

        const currentInput = inputs[i].trim();
        setProgress(prev => ({ ...prev, current: i + 1 }));

        try {
          const res = await generate(currentInput, abortControllerRef.current.signal);
          newResults.push({
            id: Date.now().toString() + i,
            input: currentInput,
            result: res,
            timestamp: Date.now(),
          });
        } catch (e: any) {
          if (e.name !== 'AbortError') {
            message.error(`第 ${i + 1} 项生成失败: ${e.message}`);
          }
        }
      }
      
      setResults(newResults);
      setIsBatch(false);
      abortControllerRef.current = null;
    } else {
      setIsBatch(false);
      try {
        const res = await generate(input.trim());
        setResults([{
          id: Date.now().toString(),
          input: input.trim(),
          result: res,
          timestamp: Date.now(),
        }]);
      } catch (e: any) {
        message.error(e.message);
      }
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      message.info('已取消批量生成');
    }
  };

  const handleCopyAll = () => {
    const allResults = results.map(r => r.result).join('\n');
    navigator.clipboard.writeText(allResults);
    message.success('已复制所有指纹');
  };

  const handleClearSelected = () => {
    setResults(prev => prev.filter(item => !selectedIds.has(item.id)));
    setSelectedIds(new Set());
    message.success('已清空选中项');
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  return (
    <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      <Card title="指纹生成" style={{ marginBottom: 24 }}>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <TextArea 
              rows={6} 
              placeholder="请输入目标 URL（每行一个）或 HTML 片段..." 
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>
          
          {error && <Alert message={error} type="error" closable />}

          {isBatch && (
            <div>
              <div style={{ marginBottom: 8 }}>正在生成: {progress.current} / {progress.total}</div>
              <Progress percent={Math.round((progress.current / progress.total) * 100)} status="active" />
            </div>
          )}

          <Space>
            <Button 
              type="primary" 
              icon={<PlayCircleOutlined />} 
              onClick={handleGenerate} 
              loading={isLoading && !isBatch}
              disabled={isLoading && isBatch}
            >
              {isBatch ? '生成中...' : '开始生成'}
            </Button>
            {isBatch && (
              <Button icon={<StopOutlined />} onClick={handleCancel} danger>
                取消本次批量
              </Button>
            )}
          </Space>
        </Space>
      </Card>

      {results.length > 0 && (
        <Card 
          title={
            <Space>
              <span>生成结果</span>
              <Tag color="blue">{results.length}</Tag>
            </Space>
          } 
          extra={
            <Space>
              <Button icon={<CopyOutlined />} onClick={handleCopyAll} size="small">
                复制全部
              </Button>
              <Popconfirm 
                title="确定要清空选中的指纹吗？" 
                onConfirm={handleClearSelected}
                disabled={selectedIds.size === 0}
              >
                <Button 
                  icon={<DeleteOutlined />} 
                  danger 
                  size="small"
                  disabled={selectedIds.size === 0}
                >
                  清空选中 ({selectedIds.size})
                </Button>
              </Popconfirm>
            </Space>
          }
        >
          <List
            dataSource={results}
            renderItem={(item) => (
              <List.Item
                key={item.id}
                style={{ flexDirection: 'column', alignItems: 'flex-start' }}
                actions={[
                  <Button 
                    type="link" 
                    size="small" 
                    onClick={() => toggleSelect(item.id)}
                    style={{ color: selectedIds.has(item.id) ? '#ff4d4f' : undefined }}
                  >
                    {selectedIds.has(item.id) ? '取消选择' : '选择'}
                  </Button>
                ]}
              >
                <div style={{ width: '100%', marginBottom: 8 }}>
                  <Tag color="geekblue"><ThunderboltOutlined /> 输入</Tag>
                  <span style={{ fontSize: 12, color: '#888' }}>{item.input}</span>
                </div>
                <div style={{ width: '100%', background: '#f5f5f5', padding: 12, borderRadius: 4, fontFamily: 'monospace' }}>
                  {item.result}
                </div>
              </List.Item>
            )}
          />
        </Card>
      )}
    </div>
  );
};

export default Generate;