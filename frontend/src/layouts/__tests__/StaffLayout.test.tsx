import { lazy, Suspense } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Role } from '@nexus/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n';
import StaffLayout from '../StaffLayout';

const mockUseAuth = vi.fn();

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('StaffLayout', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('renders RouteContent loading fallback for lazy staff child routes', async () => {
    mockUseAuth.mockReturnValue({
      token: 'staff-token',
      user: { id: 'staff-1', role: Role.SUPPORT_STAFF },
      isLoading: false,
      refreshProfile: vi.fn(),
    });

    let resolveChild!: (mod: { default: () => React.JSX.Element }) => void;
    const LazyStaffChild = lazy(
      () =>
        new Promise<{ default: () => React.JSX.Element }>((resolve) => {
          resolveChild = resolve;
        }),
    );

    render(
      <MemoryRouter initialEntries={['/staff/inbox']}>
        <Suspense fallback={<div>Full app loading</div>}>
          <Routes>
            <Route element={<StaffLayout />}>
              <Route path="/staff/inbox" element={<LazyStaffChild />} />
            </Route>
          </Routes>
        </Suspense>
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toHaveTextContent(i18n.t('common:states.loadingPage'));
    expect(screen.queryByText('Full app loading')).not.toBeInTheDocument();

    await act(async () => resolveChild({ default: () => <div>Staff Inbox Loaded</div> }));
    expect(screen.getByText('Staff Inbox Loaded')).toBeVisible();
  });

  it('uses client-side router Links for Back Home and Switch Account when forbidden', () => {
    mockUseAuth.mockReturnValue({
      token: 'buyer-token',
      user: { id: 'buyer-1', role: Role.BUYER },
      isLoading: false,
      refreshProfile: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/staff/inbox']}>
        <Routes>
          <Route element={<StaffLayout />}>
            <Route path="/staff/inbox" element={<div>Staff Inbox</div>} />
          </Route>
          <Route path="/" element={<div>Home Route</div>} />
          <Route path="/login" element={<div>Login Route</div>} />
        </Routes>
      </MemoryRouter>,
    );

    const backHome = screen.getByRole('link', { name: i18n.t('common:access.backHome') });
    expect(backHome).toHaveAttribute('href', '/');
    const switchAccount = screen.getByRole('link', {
      name: i18n.t('common:access.switchAccount'),
    });
    expect(switchAccount).toHaveAttribute('href', '/login');

    fireEvent.click(backHome);
    expect(screen.getByText('Home Route')).toBeVisible();
  });
});
