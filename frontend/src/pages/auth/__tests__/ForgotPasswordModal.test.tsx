import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import ForgotPasswordModal from '../ForgotPasswordModal';

const mockForgotPassword = vi.fn();
const mockResetPassword = vi.fn();

vi.mock('@/features/auth/services/auth', () => ({
  forgotPassword: (...args: unknown[]) => mockForgotPassword(...args),
  resetPassword: (...args: unknown[]) => mockResetPassword(...args),
}));

describe('ForgotPasswordModal', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('validates email on Step 1, focuses invalid input, and advances to Step 2 on success', async () => {
    mockForgotPassword.mockResolvedValue({ message: 'Sent' });

    render(<ForgotPasswordModal isOpen initialEmail="" onClose={vi.fn()} onSuccess={vi.fn()} />);

    const emailInput = screen.getByLabelText(/email address/i);
    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('auth:forgotPasswordModal.sendOtp') }),
    );

    await waitFor(() => {
      expect(screen.getAllByRole('alert')[0]).toHaveTextContent(
        i18n.t('auth:forgotPasswordModal.emailRequired'),
      );
    });
    expect(emailInput).toHaveFocus();

    fireEvent.change(emailInput, { target: { value: 'buyer@gmail.com' } });
    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('auth:forgotPasswordModal.sendOtp') }),
    );

    await waitFor(() => {
      expect(mockForgotPassword).toHaveBeenCalledWith('buyer@gmail.com');
    });
    expect(screen.getByLabelText(/otp verification code/i)).toBeInTheDocument();
  });

  it('enforces ResetPasswordSchema complexity on Step 2 and submits reset', async () => {
    mockForgotPassword.mockResolvedValue({ message: 'Sent' });
    mockResetPassword.mockResolvedValue({ message: 'Reset done' });
    const onClose = vi.fn();
    const onSuccess = vi.fn();

    render(
      <ForgotPasswordModal
        isOpen
        initialEmail="buyer@gmail.com"
        onClose={onClose}
        onSuccess={onSuccess}
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('auth:forgotPasswordModal.sendOtp') }),
    );
    const otpInput = await screen.findByLabelText(/otp verification code/i);

    fireEvent.change(otpInput, { target: { value: '123456' } });
    fireEvent.change(screen.getByLabelText(/^new password/i), { target: { value: 'weakpass' } });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: 'weakpass' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('auth:forgotPasswordModal.confirmReset') }),
    );

    await waitFor(() => {
      expect(screen.getAllByRole('alert')[0]).toHaveTextContent(
        i18n.t('auth:forgotPasswordModal.passwordComplexity'),
      );
    });
    expect(mockResetPassword).not.toHaveBeenCalled();

    const newPwdInput = screen.getByLabelText(/^new password/i);
    fireEvent.change(newPwdInput, { target: { value: 'Strong@123' } });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: 'Strong@123' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('auth:forgotPasswordModal.confirmReset') }),
    );

    await waitFor(() => {
      expect(mockResetPassword).toHaveBeenCalledWith('buyer@gmail.com', '123456', 'Strong@123');
    });
    expect(onSuccess).toHaveBeenCalledWith(
      'buyer@gmail.com',
      i18n.t('auth:forgotPasswordModal.resetSuccessDefault'),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
