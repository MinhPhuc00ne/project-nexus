import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import AuthLayout from '../AuthLayout';

vi.mock('../../components/Header', () => ({
  default: () => <header>Auth Header</header>,
}));

vi.mock('../../components/footer', () => ({
  default: () => <footer>Auth Footer</footer>,
}));

describe('AuthLayout', () => {
  it('applies nexus-shell and wraps child routes in PageTransition', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route
              path="/login"
              element={
                <div>
                  Login View <Link to="/register">Go Register</Link>
                </div>
              }
            />
            <Route path="/register" element={<div>Register View</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const shell = container.firstElementChild;
    expect(shell).toHaveClass('nexus-shell');
    expect(container.querySelector('.nexus-page')).toBeInTheDocument();
    expect(screen.getByText('Auth Header')).toBeVisible();
    expect(screen.getByText('Login View')).toBeVisible();
    expect(screen.getByText('Auth Footer')).toBeVisible();

    fireEvent.click(screen.getByRole('link', { name: 'Go Register' }));
    expect(screen.getByText('Register View')).toBeVisible();
  });
});
