import { useState } from 'react';
import { Button, Input, Space, Tag, Tooltip } from 'antd';
import { useAppContext } from '../../context/AppContext';

const { CheckableTag } = Tag;

const DEFAULT_CATEGORY_LABELS: Record<string, string> = {
  CMS: 'CMS',
  Switch: '交换机',
  OS: '操作系统',
  Gov: '政府资产',
};

export function CategoryBar() {
  const { state, dispatch } = useAppContext();
  const [custom, setCustom] = useState('');

  const handleSelect = (category: string) => {
    dispatch({ type: 'SET_CURRENT_CATEGORY', payload: category });
  };

  const handleAdd = () => {
    const value = custom.trim();
    if (!value) return;
    if (state.categories.includes(value)) {
      dispatch({ type: 'SET_CURRENT_CATEGORY', payload: value });
      setCustom('');
      return;
    }
    dispatch({
      type: 'SET_CATEGORIES',
      payload: [...state.categories, value],
    });
    dispatch({ type: 'SET_CURRENT_CATEGORY', payload: value });
    setCustom('');
  };

  return (
    <Space size="small" align="center">
      <Space size={4}>
        {state.categories.map((category) => (
          <CheckableTag
            key={category}
            checked={state.currentCategory === category}
            onChange={() => handleSelect(category)}
          >
            {DEFAULT_CATEGORY_LABELS[category] ?? category}
          </CheckableTag>
        ))}
      </Space>
      <Space size={4}>
        <Input
          size="small"
          style={{ width: 120 }}
          placeholder="自定义类别"
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          onPressEnter={handleAdd}
        />
        <Tooltip title="添加后将自动选中该类别，并在后续指纹生成与优化提示中使用">
          <Button size="small" type="primary" onClick={handleAdd}>
            添加
          </Button>
        </Tooltip>
      </Space>
    </Space>
  );
}


