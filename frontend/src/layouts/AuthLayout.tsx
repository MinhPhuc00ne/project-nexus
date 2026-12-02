import { Outlet } from 'react-router-dom';
import PageTransition from '../components/common/PageTransition';
import Footer from '../components/footer';
import Header from '../components/Header';

function AuthLayout() {
  return (
    <div className="nexus-shell flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] [&>.nexus-page]:flex [&>.nexus-page]:flex-1 [&>.nexus-page]:flex-col">
      <Header />
      <PageTransition>
        <Outlet />
      </PageTransition>
      <Footer />
    </div>
  );
}

export default AuthLayout;
