import type { ReactNode } from 'react';
import { Layout } from 'antd';

const { Header, Content } = Layout;

interface AppLayoutProps {
  header: ReactNode;
  children: ReactNode;
}

export function AppLayout({ header, children }: AppLayoutProps) {
  return (
    <Layout className="app-root-layout">
      <Header className="app-header">{header}</Header>
      <Content className="app-content">
        <div className="app-content-card">{children}</div>
      </Content>
    </Layout>
  );
}
