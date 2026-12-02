import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../../i18n';
import { ThemeProvider } from '../../../contexts/ThemeContext';
import ThemeToggle from '../ThemeToggle';

const ARIA_CHECKED_ATTR = 'aria-checked';
const ARIA_LABEL_ATTR = 'aria-label';

describe('ThemeToggle', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    await i18n.changeLanguage('en');
  });

  it('renders a radiogroup with Light, Dark, and System options and supports clicking', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const group = screen.getByRole('radiogroup', { name: 'Theme' });
    expect(group).toBeInTheDocument();

    const lightOption = screen.getByRole('radio', { name: 'Switch to light theme' });
    const darkOption = screen.getByRole('radio', { name: 'Switch to dark theme' });
    const systemOption = screen.getByRole('radio', { name: 'Follow system theme' });

    expect(lightOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'true');
    expect(darkOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'false');
    expect(systemOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'false');

    fireEvent.click(darkOption);
    expect(darkOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(systemOption);
    expect(systemOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'true');
  });

  it('supports keyboard navigation with ArrowRight, ArrowLeft, Home, and End', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const lightOption = screen.getByRole('radio', { name: 'Switch to light theme' });
    const darkOption = screen.getByRole('radio', { name: 'Switch to dark theme' });
    const systemOption = screen.getByRole('radio', { name: 'Follow system theme' });

    lightOption.focus();
    fireEvent.keyDown(lightOption, { key: 'ArrowRight' });
    expect(darkOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'true');
    expect(document.activeElement).toBe(darkOption);

    fireEvent.keyDown(darkOption, { key: 'End' });
    expect(systemOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'true');
    expect(document.activeElement).toBe(systemOption);

    fireEvent.keyDown(systemOption, { key: 'Home' });
    expect(lightOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'true');
    expect(document.activeElement).toBe(lightOption);

    fireEvent.keyDown(lightOption, { key: 'ArrowLeft' });
    expect(systemOption).toHaveAttribute(ARIA_CHECKED_ATTR, 'true');
  });

  it('cycles light -> dark -> system -> light in compact mode', () => {
    render(
      <ThemeProvider>
        <ThemeToggle compact />
      </ThemeProvider>,
    );

    const button = screen.getByTestId('theme-toggle');
    expect(button).toHaveAttribute(ARIA_LABEL_ATTR, 'Switch color theme. Current: Light');

    fireEvent.click(button);
    expect(button).toHaveAttribute(ARIA_LABEL_ATTR, 'Switch color theme. Current: Dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(button);
    expect(button).toHaveAttribute(ARIA_LABEL_ATTR, 'Switch color theme. Current: System');

    fireEvent.click(button);
    expect(button).toHaveAttribute(ARIA_LABEL_ATTR, 'Switch color theme. Current: Light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('translates labels cleanly between en and vi', async () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument();

    await act(async () => {
      await i18n.changeLanguage('vi');
    });

    expect(screen.getByRole('radiogroup', { name: 'Giao diện' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Chuyển sang giao diện tối' })).toBeInTheDocument();
  });
});
