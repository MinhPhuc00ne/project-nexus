import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '../SafeImage';

describe('SafeImage', () => {
  it('renders src, alt, loading, and custom className', () => {
    render(
      <SafeImage
        src="https://cdn.example.com/item.webp"
        alt="Vintage camera"
        loading="lazy"
        className="rounded-lg"
      />,
    );

    const img = screen.getByRole('img', { name: 'Vintage camera' });
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/item.webp');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveClass('rounded-lg');
  });

  it('uses DEFAULT_IMAGE_FALLBACK when src is empty and preserves explicit empty alt', () => {
    const { container } = render(<SafeImage src="" alt="" />);
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);
    expect(img).toHaveAttribute('alt', '');
  });

  it('falls back idempotently to DEFAULT_IMAGE_FALLBACK on error without looping', () => {
    const onError = vi.fn();
    render(<SafeImage src="https://cdn.example.com/broken.webp" alt="Product" onError={onError} />);

    const img = screen.getByRole('img', { name: 'Product' });
    fireEvent.error(img);
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    fireEvent.error(img);
    fireEvent.error(img);
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);
    expect(onError).toHaveBeenCalledTimes(3);
  });

  it('uses custom fallbackSrc first and falls back to DEFAULT_IMAGE_FALLBACK if fallback also fails', () => {
    render(
      <SafeImage
        src="https://cdn.example.com/primary-broken.webp"
        fallbackSrc="/images/logo.png"
        alt="Shop logo"
      />,
    );

    const img = screen.getByRole('img', { name: 'Shop logo' });
    fireEvent.error(img);
    expect(img).toHaveAttribute('src', '/images/logo.png');

    fireEvent.error(img);
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    fireEvent.error(img);
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);
  });

  it('resets fallback state when src prop changes', () => {
    const { rerender } = render(
      <SafeImage src="https://cdn.example.com/first-broken.webp" alt="Item" />,
    );

    const img = screen.getByRole('img', { name: 'Item' });
    fireEvent.error(img);
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    rerender(<SafeImage src="https://cdn.example.com/second-valid.webp" alt="Item" />);
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/second-valid.webp');

    rerender(<SafeImage src="https://cdn.example.com/first-broken.webp" alt="Item" />);
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/first-broken.webp');

    fireEvent.error(img);
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);
  });

  it('wraps image in locked aspect-ratio container when aspectRatio is square, 4/3, or 16/9', () => {
    const { rerender } = render(
      <SafeImage
        src="/images/logo.png"
        alt="Square item"
        aspectRatio="square"
        containerClassName="rounded-xl"
      />,
    );
    let img = screen.getByRole('img', { name: 'Square item' });
    expect(img.parentElement).toHaveClass('aspect-square', 'overflow-hidden', 'rounded-xl');
    expect(img).toHaveClass('h-full', 'w-full', 'object-cover');

    rerender(<SafeImage src="/images/logo.png" alt="Four three item" aspectRatio="4/3" />);
    img = screen.getByRole('img', { name: 'Four three item' });
    expect(img.parentElement).toHaveClass('aspect-[4/3]');

    rerender(<SafeImage src="/images/logo.png" alt="Wide item" aspectRatio="16/9" />);
    img = screen.getByRole('img', { name: 'Wide item' });
    expect(img.parentElement).toHaveClass('aspect-[16/9]');

    rerender(<SafeImage src="/images/logo.png" alt="Auto item" aspectRatio="auto" />);
    img = screen.getByRole('img', { name: 'Auto item' });
    expect(img.parentElement?.tagName).toBe('DIV');
    expect(img.parentElement).not.toHaveClass('aspect-square');
  });
});
