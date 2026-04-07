import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  List,
  Space,
  Tag,
  Typography,
} from 'antd';
import { useFeedbackFlow } from './hooks/useFeedbackFlow';

const { Paragraph, Text, Link, Title } = Typography;
const { TextArea } = Input;

export function FeedbackView() {
  const {
    current,
    iterations,
    currentRound,
    canIterate,
    feedbackText,
    setFeedbackText,
    loading,
    error,
    submit,
    moveToNotebook,
  } = useFeedbackFlow();

  if (!current) {
    return (
      <div className="section-wrap">
        <div className="section-title">指纹迭代</div>
        <div className="section-subtitle">Fingerprint Iteration</div>
        <Card className="nsfocus-card">
          <Alert
            type="info"
            showIcon
            message="当前没有待优化的指纹，请在“单次输入”或“批量导入”结果中点击“再次生成”后再来到这里。"
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="section-wrap">
      <div className="section-title">指纹迭代</div>
      <div className="section-subtitle">Fingerprint Iteration</div>
      <Card className="nsfocus-card" style={{ marginBottom: 0 }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Form layout="vertical">
            <Card type="inner" className="nsfocus-card-inner" title="当前指纹概览">
            <Paragraph>
              <Text strong>指纹内容：</Text>
              <Text code>{current.fingerprint}</Text>
            </Paragraph>
            <Paragraph>
              <Text strong>FOFA 查询语句：</Text>
              <Text code>{current.fofaQuery}</Text>
            </Paragraph>
            <Paragraph>
              <Text strong>FOFA 链接：</Text>
              <Link href={current.fofaUrl} target="_blank" rel="noreferrer">
                {current.fofaUrl}
              </Link>
            </Paragraph>
            <Paragraph type="secondary">
              当前已优化轮次：{iterations.length} / 3
            </Paragraph>
          </Card>

          <Form.Item
            label={
              <Space>
                <span>本轮反馈内容</span>
                <Tag color="blue">第 {currentRound} 轮</Tag>
              </Space>
            }
          >
            <TextArea
              value={feedbackText}
              onChange={(event) => setFeedbackText(event.target.value)}
              placeholder="例如：当前 FOFA 结果包含大量无关资产，请强调某些独特路径、标题或脚本特征……"
              rows={4}
              maxLength={500}
              showCount
            />
          </Form.Item>

          {error && <Alert type="error" showIcon message={error} />}

          {!canIterate && (
            <Alert
              type="warning"
              showIcon
              message="已达到 3 轮优化上限，可转入记事本做后续人工分析。"
            />
          )}

          <Space>
            <Button
              type="primary"
              onClick={() => {
                void submit();
              }}
              loading={loading}
              disabled={!canIterate}
            >
              提交优化
            </Button>
            <Button onClick={moveToNotebook}>转到记事本</Button>
          </Space>
        </Form>

        <div>
          <Title level={5}>历史迭代记录</Title>
          {iterations.length === 0 ? (
            <Paragraph type="secondary">
              暂无历史记录，提交第一轮反馈后会在此展示每轮指纹变化。
            </Paragraph>
          ) : (
            <List
              bordered
              size="small"
              dataSource={iterations}
              renderItem={(item) => (
                <List.Item>
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Space>
                      <Tag color="blue">第 {item.round} 轮</Tag>
                      <Text type="secondary">{item.createdAt}</Text>
                    </Space>
                    <Paragraph>
                      <Text strong>反馈：</Text>
                      <Text>{item.feedbackText}</Text>
                    </Paragraph>
                    <Paragraph>
                      <Text strong>指纹：</Text>
                      <Text code>{item.fingerprint}</Text>
                    </Paragraph>
                    <Paragraph>
                      <Text strong>FOFA：</Text>
                      <Text code>{item.fofaQuery}</Text>
                    </Paragraph>
                    <Paragraph>
                      <Text strong>链接：</Text>
                      <Link href={item.fofaUrl} target="_blank" rel="noreferrer">
                        {item.fofaUrl}
                      </Link>
                    </Paragraph>
                  </Space>
                </List.Item>
              )}
            />
          )}
        </div>
        </Space>
      </Card>
    </div>
  );
}

