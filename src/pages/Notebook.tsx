import React, { useState, useEffect } from 'react';
import { Card, List, Button, Space, Tag, Empty, Popconfirm, message, Input } from 'antd';
import { CopyOutlined, DeleteOutlined, SaveOutlined } from '@ant-design/icons';

interface NoteItem {
  id: string;
  content: string;
  date: string;
}

const Notebook: React.FC = () => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [newNoteContent, setNewNoteContent] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('fingerprint-generator-notes');
    if (saved) {
      try {
        setNotes(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load notes');
      }
    }
  }, []);

  const saveNotes = (updatedNotes: NoteItem[]) => {
    setNotes(updatedNotes);
    localStorage.setItem('fingerprint-generator-notes', JSON.stringify(updatedNotes));
  };

  const handleAddNote = () => {
    if (!newNoteContent.trim()) return;
    const newNote: NoteItem = {
      id: Date.now().toString(),
      content: newNoteContent,
      date: new Date().toLocaleString(),
    };
    saveNotes([newNote, ...notes]);
    setNewNoteContent('');
    message.success('已添加到笔记本');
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

  const handleCopyAll = () => {
    const allContent = notes.map(n => n.content).join('\n');
    navigator.clipboard.writeText(allContent);
    message.success('已复制所有内容');
  };

  const handleClearSelected = () => {
    const remaining = notes.filter(n => !selectedIds.has(n.id));
    saveNotes(remaining);
    setSelectedIds(new Set());
    message.success('已删除选中项');
  };

  const handleDeleteOne = (id: string) => {
    const remaining = notes.filter(n => n.id !== id);
    saveNotes(remaining);
    message.success('已删除');
  };

  return (
    <div style={{ padding: '24px', maxWidth: 1000, margin: '0 auto' }}>
      <Card 
        title="指纹笔记本" 
        style={{ marginBottom: 24 }}
        extra={
          <Space>
            <Button icon={<CopyOutlined />} onClick={handleCopyAll} disabled={notes.length === 0}>
              复制全部
            </Button>
            <Popconfirm 
              title="确定清空选中项？" 
              onConfirm={handleClearSelected}
              disabled={selectedIds.size === 0}
            >
              <Button 
                icon={<DeleteOutlined />} 
                danger 
                disabled={selectedIds.size === 0}
              >
                清空选中 ({selectedIds.size})
              </Button>
            </Popconfirm>
          </Space>
        }
      >
        <Space.Compact style={{ width: '100%', marginBottom: 16 }}>
          <Input 
            placeholder="输入指纹内容，点击添加保存..." 
            value={newNoteContent}
            onChange={(e) => setNewNoteContent(e.target.value)}
            onPressEnter={handleAddNote}
          />
          <Button type="primary" icon={<SaveOutlined />} onClick={handleAddNote}>
            添加
          </Button>
        </Space.Compact>

        {notes.length === 0 ? (
          <Empty description="暂无保存的指纹" />
        ) : (
          <List
            dataSource={notes}
            renderItem={(item) => (
              <List.Item
                key={item.id}
                actions={[
                  <Button 
                    type="link" 
                    size="small" 
                    onClick={() => toggleSelect(item.id)}
                    style={{ color: selectedIds.has(item.id) ? '#ff4d4f' : undefined }}
                  >
                    {selectedIds.has(item.id) ? '取消选择' : '选择'}
                  </Button>,
                  <Popconfirm title="确定删除？" onConfirm={() => handleDeleteOne(item.id)}>
                    <Button type="link" size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                ]}
              >
                <List.Item.Meta
                  title={<span style={{ fontFamily: 'monospace' }}>{item.content}</span>}
                  description={`保存于: ${item.date}`}
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
};

export default Notebook;