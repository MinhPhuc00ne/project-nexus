import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import RegisterForm from '../registerForm';

const mockRegister = vi.fn();
const mockVerifyEmail = vi.fn();

vi.mock('@/features/auth/services/auth', () => ({
  register: (...args: unknown[]) => mockRegister(...args),
  verifyEmail: (...args: unknown[]) => mockVerifyEmail(...args),
  RegistrationError: class RegistrationError extends Error {
    status: number;
    messages: string[];
    constructor(status: number, messages: string[]) {
      super(messages.join(', '));
      this.status = status;
      this.messages = messages;
    }
  },
}));

describe('RegisterForm', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('shows error summary and focuses first invalid field when Send OTP is clicked empty', async () => {
    render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: i18n.t('auth:registerForm.sendOtp') }));

    const alert = screen.getAllByRole('alert')[0];
    expect(alert).toHaveTextContent(i18n.t('auth:registerForm.errorSummaryTitle'));
    expect(alert).toHaveTextContent(i18n.t('auth:registerForm.errors.fullNameRequired'));
    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveFocus();
    });
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('sends OTP when valid and focuses OTP input, then validates OTP format on submit', async () => {
    mockRegister.mockResolvedValue({ message: 'OTP sent to your email.' });

    render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Alex Morgan' } });
    fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'alex@gmail.com' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'Strong@123' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'Strong@123' },
    });
    fireEvent.click(screen.getByRole('checkbox'));

    fireEvent.click(screen.getByRole('button', { name: i18n.t('auth:registerForm.sendOtp') }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith('alex@gmail.com', 'Strong@123', 'Alex Morgan');
    });

    const otpInput = screen.getByLabelText(/otp verification code/i);
    expect(otpInput).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: i18n.t('auth:registerForm.submitVerify') }));

    expect(screen.getAllByRole('alert')[0]).toHaveTextContent(
      i18n.t('auth:registerForm.errors.otpRequired'),
    );
    await waitFor(() => {
      expect(otpInput).toHaveFocus();
    });
  });
});
