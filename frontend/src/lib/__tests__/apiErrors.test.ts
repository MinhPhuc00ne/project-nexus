import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it, beforeEach } from 'vitest';
import i18n from '../../i18n';
import {
  getApiErrorMessage,
  getApiErrorMessages,
  toUserErrorMessage,
  UserFacingError,
} from '../apiErrors';

describe('apiErrors', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('vi');
  });

  it('extracts deduplicated error messages from errors array', () => {
    const result = getApiErrorMessages({
      errors: ['Email is invalid', 'Email is invalid', ' Password too short '],
      message: 'Fallback message',
    });

    expect(result).toEqual(['Email is invalid', 'Password too short']);
  });

  it('translates known backend errorCode based on active language', async () => {
    expect(getApiErrorMessage({ errorCode: 'CANNOT_PURCHASE_OWN_PRODUCT', message: 'Raw' })).toBe(
      'Bạn không thể tự mua sản phẩm do chính shop của mình đăng bán.',
    );

    await i18n.changeLanguage('en');
    expect(getApiErrorMessage({ errorCode: 'CANNOT_PURCHASE_OWN_PRODUCT', message: 'Raw' })).toBe(
      'You cannot purchase products listed by your own shop.',
    );
  });

  it('suppresses raw backend message strings when errorCode and errors are absent', async () => {
    expect(getApiErrorMessages({ message: 'PrismaClientKnownRequestError: P2002' })).toEqual([]);
    expect(getApiErrorMessage({ message: 'Unauthorized' })).toBe(
      'Đã xảy ra lỗi. Vui lòng thử lại.',
    );

    await i18n.changeLanguage('en');
    expect(getApiErrorMessage({ message: 'Unauthorized' })).toBe(
      'Something went wrong. Please try again.',
    );
    expect(
      getApiErrorMessage({ errorCode: 'UNMAPPED_BACKEND_CODE', message: 'Raw SQL error' }),
    ).toBe('Something went wrong. Please try again.');
  });

  it('returns default fallback when payload is empty or invalid', () => {
    expect(getApiErrorMessage(null, 'Default error')).toBe('Default error');
    expect(getApiErrorMessage({})).toBe('Đã xảy ra lỗi. Vui lòng thử lại.');
  });

  describe('toUserErrorMessage', () => {
    it('preserves localized ApiRequestError and RegistrationError messages', () => {
      const apiErr = new Error('Không đủ số dư ví.');
      apiErr.name = 'ApiRequestError';
      expect(toUserErrorMessage(apiErr, 'Fallback')).toBe('Không đủ số dư ví.');

      const regErr = new Error('Email đã tồn tại.');
      regErr.name = 'RegistrationError';
      expect(toUserErrorMessage(regErr, 'Fallback')).toBe('Email đã tồn tại.');

      const userErr = new UserFacingError('Vui lòng nhập đường dẫn ảnh banner hợp lệ.');
      expect(toUserErrorMessage(userErr, 'Fallback')).toBe(
        'Vui lòng nhập đường dẫn ảnh banner hợp lệ.',
      );
    });

    it('maps AxiosError network failures and response errorCodes while suppressing raw messages', async () => {
      const headers = new AxiosHeaders();
      const networkErr = new AxiosError('Network Error', 'ERR_NETWORK', { headers });
      expect(toUserErrorMessage(networkErr)).toBe(i18n.t('errors:network'));

      await i18n.changeLanguage('en');
      const codedErr = new AxiosError(
        'Request failed with status code 400',
        'ERR_BAD_REQUEST',
        { headers },
        undefined,
        {
          data: { errorCode: 'CANNOT_PURCHASE_OWN_PRODUCT', message: 'Raw server detail' },
          status: 400,
          statusText: 'Bad Request',
          headers,
          config: { headers },
        },
      );
      expect(toUserErrorMessage(codedErr, 'Fallback')).toBe(
        'You cannot purchase products listed by your own shop.',
      );

      const rawAxiosErr = new AxiosError(
        'Request failed with status code 500',
        'ERR_BAD_RESPONSE',
        { headers },
        undefined,
        {
          data: { message: 'Internal PostgreSQL relation missing' },
          status: 500,
          statusText: 'Internal Server Error',
          headers,
          config: { headers },
        },
      );
      expect(toUserErrorMessage(rawAxiosErr, 'Friendly fallback')).toBe('Friendly fallback');
    });

    it('suppresses plain Error messages and unknown error objects', () => {
      expect(
        toUserErrorMessage(
          new Error('TypeError: Cannot read properties of undefined'),
          'Safe message',
        ),
      ).toBe('Safe message');
      expect(toUserErrorMessage({ unexpected: true }, 'Safe message')).toBe('Safe message');
      expect(toUserErrorMessage(null)).toBe('Đã xảy ra lỗi. Vui lòng thử lại.');
    });
  });
});
