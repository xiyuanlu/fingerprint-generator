import { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useAppContext } from '../../context/AppContext';
import type { NotebookItem } from '../../context/AppTypes';

const { Paragraph, Text } = Typography;

export function NotebookView() {
  const { state, dispatch } = useAppContext();
  const [keyword, setKeyword] = useState('');
  const [editing, setEditing] = useState<NotebookItem | null>(null);
  const [editingNotes, setEditingNotes] = useState('');

  const dataSource = useMemo(
    () =>
      state.notebookItems
        .filter((item) => {
          if (!keyword.trim()) return true;
          const lower = keyword.trim().toLowerCase();
          return (
            item.urlOrAssetName.toLowerCase().includes(lower) ||
            (item.notes ?? '').toLowerCase().includes(lower)
          );
        })
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [state.notebookItems, keyword],
  );

  const columns: ColumnsType<NotebookItem> = [
    {
      title: '资产 / URL',
      dataIndex: 'urlOrAssetName',
      key: 'urlOrAssetName',
      render: (value: string) => <Text>{value}</Text>,
    },
    {
      title: '类别',
      dataIndex: 'category',
      key: 'category',
      width: 140,
      render: (category?: string) =>
        category ? <Tag color="green">{category}</Tag> : <Text type="secondary">未指定</Text>,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 200,
      render: (value: string) => (
        <Text type="secondary">{new Date(value).toLocaleString()}</Text>
      ),
    },
    {
      title: '备注',
      dataIndex: 'notes',
      key: 'notes',
      ellipsis: true,
      render: (value?: string) =>
        value ? (
          <Text>{value}</Text>
        ) : (
          <Text type="secondary">点击“编辑”添加备注</Text>
        ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      render: (_, item) => (
        <Space>
          <Button
            type="link"
            onClick={() => {
              setEditing(item);
              setEditingNotes(item.notes ?? '');
            }}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除该记事本记录？"
            okText="删除"
            cancelText="取消"
            onConfirm={() =>
              dispatch({ type: 'DELETE_NOTEBOOK_ITEM', payload: item.id })
            }
          >
            <Button type="link" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const handleSave = () => {
    if (!editing) return;
    dispatch({
      type: 'UPDATE_NOTEBOOK_ITEM',
      payload: {
        id: editing.id,
        notes: editingNotes,
        updatedAt: new Date().toISOString(),
      },
    });
    setEditing(null);
  };

  return (
    <div className="section-wrap">
      <div className="section-title">记事本</div>
      <div className="section-subtitle">Notebook</div>
      <Card className="nsfocus-card" style={{ marginBottom: 0 }}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Input.Search
          allowClear
          placeholder="按资产名称 / URL / 备注搜索"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />

        <Paragraph type="secondary">
          仅支持从「指纹迭代」中转入：当迭代几轮后指纹仍不够精确时，可点击“转到记事本”加入此处，便于后续人工分析和优化。
        </Paragraph>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={dataSource}
          size="small"
          pagination={{ pageSize: 10, showSizeChanger: false }}
        />
        </Space>
      </Card>

      <Modal
        title="编辑记事本记录"
        open={editing != null}
        onOk={handleSave}
        onCancel={() => setEditing(null)}
      >
        {editing && (
          <Space direction="vertical" size="small" style={{ width: '100%' }}>
            <Paragraph>
              <Text strong>资产 / URL：</Text>
              <Text>{editing.urlOrAssetName}</Text>
            </Paragraph>
            <Paragraph>
              <Text strong>原始指纹：</Text>
              <Text code>{editing.originalFingerprint}</Text>
            </Paragraph>
            <Paragraph>
              <Text strong>备注：</Text>
            </Paragraph>
            <Input.TextArea
              rows={4}
              value={editingNotes}
              onChange={(event) => setEditingNotes(event.target.value)}
              maxLength={500}
              showCount
            />
          </Space>
        )}
      </Modal>
    </div>
  );
}


