import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { UiProvider } from './components/ui';
import Layout from './Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { OrdersList, OrderDetail } from './pages/Orders';
import { EnquiriesList, EnquiryDetail } from './pages/Enquiries';
import { ProductsList, ProductForm } from './pages/Products';
import { NewsList, NewsForm } from './pages/News';
import { PagesList, PageEditor } from './pages/Pages';
import HomePage from './pages/HomePage';
import { DiscountsList, DiscountForm } from './pages/Discounts';
import MediaLibrary from './pages/MediaLibrary';
import { UsersList, UserForm } from './pages/Users';
import Settings from './pages/Settings';
import ActivityLog from './pages/ActivityLog';
import Profile from './pages/Profile';

function Guard({ children, adminOnly }) {
  const { user, isAdmin } = useAuth();
  if (user === undefined) return <div className="ad-empty">Loading…</div>;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/admin" replace />;
  return children;
}

export default function AdminApp() {
  return (
    <BrowserRouter>
      <UiProvider>
        <AuthProvider>
          <Routes>
            <Route path="/admin/login" element={<Login />} />
            <Route path="/admin" element={<Guard><Layout /></Guard>}>
              <Route index element={<Dashboard />} />
              <Route path="orders" element={<OrdersList />} />
              <Route path="orders/:id" element={<OrderDetail />} />
              <Route path="enquiries" element={<EnquiriesList />} />
              <Route path="enquiries/:id" element={<EnquiryDetail />} />
              <Route path="discounts" element={<DiscountsList />} />
              <Route path="discounts/:id" element={<DiscountForm />} />
              <Route path="products" element={<ProductsList />} />
              <Route path="products/:id" element={<ProductForm />} />
              <Route path="news" element={<NewsList />} />
              <Route path="news/:id" element={<NewsForm />} />
              <Route path="home" element={<HomePage />} />
              <Route path="pages" element={<PagesList />} />
              <Route path="pages/:pageId" element={<PageEditor />} />
              <Route path="media" element={<MediaLibrary />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Guard adminOnly><Settings /></Guard>} />
              <Route path="users" element={<Guard adminOnly><UsersList /></Guard>} />
              <Route path="users/:id" element={<Guard adminOnly><UserForm /></Guard>} />
              <Route path="activity" element={<Guard adminOnly><ActivityLog /></Guard>} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Routes>
        </AuthProvider>
      </UiProvider>
    </BrowserRouter>
  );
}
