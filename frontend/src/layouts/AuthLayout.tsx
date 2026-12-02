import { Outlet } from 'react-router-dom';
import Footer from '../components/footer';
import Header from '../components/Header';

function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}

export default AuthLayout;
