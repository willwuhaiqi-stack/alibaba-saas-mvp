import React, { useState, useEffect } from 'react';
import { Layout, Menu, theme, Card, Button, Typography, message as antMessage, Table, Avatar } from 'antd';
import { UserOutlined, ShoppingCartOutlined, SafetyCertificateOutlined, SyncOutlined } from '@ant-design/icons';

const { Header, Content, Footer } = Layout;
const { Title, Paragraph } = Typography;

interface AlibabaProduct {
    product_id: number;
    subject: string;
    image_urls: string[];
    price: string;
    moq: string;
}

const App: React.FC = () => {
  const {
    token: { colorBgContainer },
  } = theme.useToken();

  const [backendStatus, setBackendStatus] = useState('Loading...');
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<AlibabaProduct[]>([]);
  const [syncLoading, setSyncLoading] = useState(false);

  useEffect(() => {
    // Health Check
    fetch('/api/v1/health')
      .then(res => res.json())
      .then(data => setBackendStatus(data.status))
      .catch(err => setBackendStatus('Error connecting to backend'));
      
    // Check for Alibaba Callback Code
    const query = new URLSearchParams(window.location.search);
    const code = query.get('code');
    if (code && token) {
        handleAlibabaCallback(code);
    }
  }, []);

  const handleLogin = async () => {
      // Mock Login for MVP
      try {
          const formData = new FormData();
          formData.append('username', 'admin@example.com');
          formData.append('password', 'password123');
          
          const res = await fetch('/api/v1/login/access-token', {
              method: 'POST',
              body: formData,
          });
          
          const data = await res.json();
          if (res.ok) {
              localStorage.setItem('token', data.access_token);
              setToken(data.access_token);
              antMessage.success("Logged in successfully!");
          } else {
              antMessage.error(`Login failed: ${data.detail}`);
          }
      } catch (error) {
          console.error(error);
          antMessage.error("Login request failed");
      }
  };

  const connectAlibaba = async () => {
      if (!token) {
          antMessage.warning("Please login first (Mock Login needed)");
          return;
      }
      try {
          setLoading(true);
          const res = await fetch('/api/v1/alibaba/url', {
              headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          window.location.href = data.url;
      } catch (error) {
          antMessage.error("Failed to get auth URL");
      } finally {
          setLoading(false);
      }
  };

  const handleAlibabaCallback = async (code: string) => {
      try {
          setLoading(true);
          antMessage.loading("Exchanging code for token...", 0);
          const res = await fetch(`/api/v1/alibaba/callback?code=${code}`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          antMessage.destroy();
          if (res.ok) {
              antMessage.success(`Connected! Alibaba User ID: ${data.user_id}`);
              // Clear code from URL
              window.history.replaceState({}, document.title, "/");
          } else {
              antMessage.error(`Error: ${data.detail}`);
          }
      } catch (error) {
          antMessage.destroy();
          antMessage.error("Callback failed");
      } finally {
          setLoading(false);
      }
  };
  
  const syncProducts = async () => {
      if (!token) return;
      setSyncLoading(true);
      try {
          const res = await fetch('/api/v1/alibaba/products/sync', {
              headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          if (res.ok) {
              setProducts(data);
              antMessage.success(`Synced ${data.length} products`);
          } else {
              antMessage.error(`Sync failed: ${data.detail}`);
          }
      } catch (error) {
          antMessage.error("Sync request error");
      } finally {
          setSyncLoading(false);
      }
  };

  const columns = [
      {
          title: 'Image',
          dataIndex: 'image_urls',
          key: 'image',
          render: (images: string[]) => <Avatar shape="square" size={64} src={images[0]} />
      },
      {
          title: 'Subject',
          dataIndex: 'subject',
          key: 'subject',
      },
      {
          title: 'Price (FOB)',
          dataIndex: 'price',
          key: 'price',
      },
      {
          title: 'MOQ',
          dataIndex: 'moq',
          key: 'moq',
      }
  ];

  return (
    <Layout className="layout" style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center' }}>
        <div className="demo-logo" style={{ color: 'white', marginRight: '20px', fontWeight: 'bold', fontSize: '18px' }}>SaaS MVP</div>
        <Menu
          theme="dark"
          mode="horizontal"
          defaultSelectedKeys={['1']}
          items={[
              { key: '1', icon: <UserOutlined />, label: 'Dashboard' },
              { key: '2', icon: <ShoppingCartOutlined />, label: 'Products' },
          ]}
        />
      </Header>
      <Content style={{ padding: '0 50px', marginTop: '20px' }}>
        <div className="site-layout-content" style={{ background: colorBgContainer, padding: 24, minHeight: 280 }}>
          <Card title="System Status" style={{ marginBottom: 20 }}>
            <p>Backend Status: <strong>{backendStatus}</strong></p>
          </Card>

          <Card title="Merchant Integration" bordered={false} style={{ marginBottom: 20 }}>
             <Title level={4}>Connect your Alibaba.com Account</Title>
             <Paragraph>
                 Authorize this application to access your products and orders on Alibaba.com.
             </Paragraph>
             
             {!token ? (
                 <Button type="primary" onClick={handleLogin}>
                    Login (Simulation)
                 </Button>
             ) : (
                 <Button 
                    type="primary" 
                    icon={<SafetyCertificateOutlined />} 
                    size="large"
                    onClick={connectAlibaba}
                    loading={loading}
                    style={{ backgroundColor: '#ff6a00', marginRight: 10 }}
                 >
                    Authorize Alibaba.com
                 </Button>
             )}
          </Card>
          
          {token && (
              <Card 
                title="Product Synchronization" 
                extra={
                    <Button 
                        type="primary" 
                        icon={<SyncOutlined />} 
                        onClick={syncProducts}
                        loading={syncLoading}
                    >
                        Sync Products
                    </Button>
                }
              >
                  <Table 
                    dataSource={products} 
                    columns={columns} 
                    rowKey="product_id"
                    locale={{ emptyText: 'No products synced yet. Click "Sync Products" to fetch data.' }}
                  />
              </Card>
          )}
        </div>
      </Content>
      <Footer style={{ textAlign: 'center' }}>SaaS MVP ©2023 Created by Trae AI</Footer>
    </Layout>
  );
};

export default App;
