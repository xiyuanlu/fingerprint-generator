import { useState } from 'react';
import { Layout } from 'antd';
import { AppLayout } from './layout/AppLayout';
import { AppHeader } from './layout/AppHeader';
import { SingleInputView } from './features/single-input/SingleInputView';
import { BatchImportView } from './features/batch-import/BatchImportView';
import { FeedbackView } from './features/feedback/FeedbackView';
import { NotebookView } from './features/notebook/NotebookView';

function App() {
  const [activeKey, setActiveKey] = useState('single');

  const handleRequestFeedback = () => {
    setActiveKey('feedback');
  };

  const renderContent = () => {
    switch (activeKey) {
      case 'single':
        return <SingleInputView onRequestFeedback={handleRequestFeedback} />;
      case 'batch':
        return <BatchImportView onRequestFeedback={handleRequestFeedback} />;
      case 'feedback':
        return <FeedbackView />;
      case 'notebook':
        return <NotebookView />;
      default:
        return <SingleInputView onRequestFeedback={handleRequestFeedback} />;
    }
  };

  return (
    <Layout className="app-root-layout">
      <AppLayout
        header={
          <AppHeader activeKey={activeKey} onNavChange={setActiveKey} />
        }
      >
        {renderContent()}
      </AppLayout>
    </Layout>
  );
}

export default App;
