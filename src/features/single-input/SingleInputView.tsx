import { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  Progress,
  Space,
  Typography,
} from 'antd';
import { useSingleInput } from './hooks/useSingleInput';
import { useAppContext } from '../../context/AppContext';

const { Paragraph, Text, Link } = Typography;

const PROGRESS_LABELS: Record<string, string> = {
  fetching: '正在抓取页面…',
  generating: '正在生成指纹（大模型推理中，请稍候）…',
};

interface SingleInputViewProps {
  onRequestFeedback?: () => void;
}

export function SingleInputView({ onRequestFeedback }: SingleInputViewProps) {
  const [url, setUrl] = useState('');
  const {
    loading,
    error,
    result,
    progressStep,
    progressPercent,
    onSubmit,
    cancel,
  } = useSingleInput();
  const { dispatch } = useAppContext();

  const handleFinish = () => {
    void onSubmit(url);
  };

  return (
    <div className="section-wrap">
      <div className="section-title">单次输入</div>
      <div className="section-subtitle">Single Input</div>
      <Card className="nsfocus-card" style={{ marginBottom: 0 }}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Form layout="inline" onFinish={handleFinish} style={{ gap: 8 }}>
            <Form.Item style={{ flex: 1, marginBottom: 0 }}>
              <Input
                placeholder="请输入目标站点 URL，例如：https://www.example.com/"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
            </Form.Item>
            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                disabled={loading}
              >
                提取指纹
              </Button>
              {loading && (
                <Button style={{ marginLeft: 8 }} onClick={cancel}>
                  取消
                </Button>
              )}
            </Form.Item>
          </Form>

        {loading && (
          <Progress
            percent={progressPercent}
            status="active"
            style={{ marginTop: 8 }}
            format={() => PROGRESS_LABELS[progressStep] ?? '处理中…'}
          />
        )}

        {error && (
          <Alert type="error" message={error} showIcon />
        )}

        {result && (
          <Card
            type="inner"
            className="nsfocus-card-inner"
            title="指纹结果"
            style={{ marginTop: 16 }}
            extra={
              <Button
                size="small"
                onClick={() => {
                  dispatch({
                    type: 'SET_ACTIVE_FINGERPRINT',
                    payload: result.id,
                  });
                  onRequestFeedback?.();
                }}
              >
                再次生成
              </Button>
            }
          >
            <Paragraph>
              <Text strong>指纹内容：</Text>
              <Text code>{result.fingerprint}</Text>
            </Paragraph>
            <Paragraph>
              <Text strong>FOFA 查询语句：</Text>
              <Text code>{result.fofaQuery}</Text>
            </Paragraph>
            <Paragraph>
              <Text strong>FOFA 链接：</Text>
              <Link href={result.fofaUrl} target="_blank" rel="noreferrer">
                {result.fofaUrl}
              </Link>
            </Paragraph>
          </Card>
        )}
        </Space>
      </Card>
    </div>
  );
}


