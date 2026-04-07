import { useState, type ChangeEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Form,
  Input,
  List,
  Progress,
  Space,
  Tag,
  Typography,
} from 'antd';
import { useAppContext } from '../../context/AppContext';
import { useBatchImport, BATCH_FETCH_CONCURRENCY } from './hooks/useBatchImport';
import { CategoryBar } from '../category-shortcuts/CategoryBar';

const { Paragraph, Text, Link, Title } = Typography;

interface BatchImportViewProps {
  onRequestFeedback?: () => void;
}

export function BatchImportView({ onRequestFeedback }: BatchImportViewProps) {
  const { dispatch } = useAppContext();
  const [assetName, setAssetName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const {
    loading,
    items,
    successCount,
    errorCount,
    total,
    summaryFingerprint,
    summaryFofaQuery,
    summaryFofaUrl,
    summaryResultId,
    error,
    progressStep,
    progressPercent,
    onSubmit,
  } = useBatchImport();

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null;
    setFile(nextFile);
  };

  const handleStart = () => {
    if (!file || !assetName.trim()) return;
    void onSubmit(assetName.trim(), file);
  };

  const BATCH_PROGRESS_LABELS: Record<string, string> = {
    fetching: total > 0
      ? `正在抓取页面（${successCount + errorCount}/${total}）…`
      : '正在抓取页面…',
    generating: '正在生成指纹（大模型推理中，请稍候）…',
  };

  return (
    <div className="section-wrap">
      <div className="section-title">批量导入</div>
      <div className="section-subtitle">Batch Import</div>
      <Card className="nsfocus-card" style={{ marginBottom: 0 }}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Space
            direction="horizontal"
            align="center"
            style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}
          >
            <Paragraph style={{ marginBottom: 0 }} type="secondary">
              请选择当前资产的类别（用于辅助生成更精准的指纹）：
            </Paragraph>
            <CategoryBar />
          </Space>

        <Form layout="inline" style={{ gap: 8 }}>
          <Form.Item label="资产名称" style={{ marginBottom: 0, flex: 1 }}>
            <Input
              placeholder="例如：某系统 / 某业务集群"
              value={assetName}
              onChange={(event) => setAssetName(event.target.value)}
            />
          </Form.Item>
          <Form.Item label="URL 列表 (.txt)" style={{ marginBottom: 0 }}>
            <input
              type="file"
              accept=".txt"
              onChange={handleFileChange}
            />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              onClick={handleStart}
              disabled={!file || !assetName.trim()}
              loading={loading}
            >
              开始批量提取
            </Button>
          </Form.Item>
        </Form>

        <Paragraph type="secondary">
          每行一个 URL，系统会使用 Web Worker 以最多 {BATCH_FETCH_CONCURRENCY} 并发抓取页面，并基于所有成功样本生成一条资产级指纹。
        </Paragraph>

        {error && <Alert type="error" message={error} showIcon />}

        {loading && (
          <Progress
            percent={progressPercent}
            status="active"
            style={{ marginTop: 8 }}
            format={() => BATCH_PROGRESS_LABELS[progressStep] ?? '处理中…'}
          />
        )}

        {total > 0 && (
          <>
            <Space size="large" style={{ marginTop: loading ? 8 : 0 }}>
              <Space>
                <Badge status="processing" text={`成功：${successCount}`} />
                <Badge status="error" text={`失败：${errorCount}`} />
                <Badge status="default" text={`总数：${total}`} />
              </Space>
            </Space>

            {errorCount > 0 && (
              <Alert
                type="warning"
                showIcon
                message="部分目标抓取失败，可根据错误信息排查 CORS 或网络问题。"
              />
            )}

            {summaryFingerprint && (
              <Card
                type="inner"
                className="nsfocus-card-inner"
                style={{ marginTop: 16 }}
                title={
                  <Space>
                    <Title level={5} style={{ margin: 0 }}>
                      汇总指纹（基于所有成功样本）
                    </Title>
                  </Space>
                }
                extra={
                  <Button
                    size="small"
                    onClick={() => {
                      if (summaryResultId) {
                        dispatch({
                          type: 'SET_ACTIVE_FINGERPRINT',
                          payload: summaryResultId,
                        });
                      }
                      onRequestFeedback?.();
                    }}
                  >
                    再次生成
                  </Button>
                }
              >
                <Paragraph>
                  <Text strong>指纹内容：</Text>
                  <Text code>{summaryFingerprint}</Text>
                </Paragraph>
                <Paragraph>
                  <Text strong>FOFA 查询语句：</Text>
                  <Text code>{summaryFofaQuery}</Text>
                </Paragraph>
                {summaryFofaUrl && (
                  <Paragraph>
                    <Text strong>FOFA 链接：</Text>
                    <Link href={summaryFofaUrl} target="_blank" rel="noreferrer">
                      {summaryFofaUrl}
                    </Link>
                  </Paragraph>
                )}
              </Card>
            )}

            <List
              bordered
              size="small"
              header="参与分析的样本 URL 列表（每个 URL 下方显示当前步骤）"
              dataSource={items}
              renderItem={(item) => (
                <List.Item>
                  <Space direction="vertical" style={{ width: '100%' }} size={4}>
                    <Space align="center" style={{ justifyContent: 'space-between', width: '100%' }}>
                      <Text code style={{ fontSize: 12 }}>{item.url}</Text>
                      <StatusTag status={item.status} />
                    </Space>
                    <StepHint status={item.status} />
                    {item.error && (
                      <Text type="danger" style={{ fontSize: 12 }}>
                        {item.error}
                      </Text>
                    )}
                  </Space>
                </List.Item>
              )}
            />
          </>
        )}

        {total === 0 && (
          <Alert
            type="info"
            showIcon
            message="上传包含 URL 的 .txt 文件并点击“开始批量提取”，系统会基于所有成功样本生成一条资产指纹。"
          />
        )}
        </Space>
      </Card>
    </div>
  );
}

interface StatusTagProps {
  status: 'pending' | 'running' | 'success' | 'error';
}

function StatusTag({ status }: StatusTagProps) {
  switch (status) {
    case 'pending':
      return <Tag>等待中</Tag>;
    case 'running':
      return <Tag color="processing">抓取中</Tag>;
    case 'success':
      return <Tag color="success">成功</Tag>;
    case 'error':
      return <Tag color="error">失败</Tag>;
    default:
      return null;
  }
}

function StepHint({ status }: StatusTagProps) {
  switch (status) {
    case 'pending':
      return <Text type="secondary" style={{ fontSize: 12 }}>步骤：等待抓取</Text>;
    case 'running':
      return <Text type="secondary" style={{ fontSize: 12 }}>步骤：正在抓取页面</Text>;
    case 'success':
      return <Text type="secondary" style={{ fontSize: 12 }}>步骤：已抓取，参与汇总</Text>;
    case 'error':
      return <Text type="secondary" style={{ fontSize: 12 }}>步骤：抓取失败</Text>;
    default:
      return null;
  }
}

