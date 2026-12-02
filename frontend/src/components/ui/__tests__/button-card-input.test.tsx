import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Search } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
} from '../index';

describe('Button, Card, and Input primitives', () => {
  it('renders Button variants, sizes, loading state, and forwards ref', () => {
    const buttonRef = createRef<HTMLButtonElement>();
    const handleClick = vi.fn();

    render(
      <Button ref={buttonRef} variant="destructive" size="lg" onClick={handleClick}>
        Delete Item
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Delete Item' });
    expect(button).toHaveAttribute('type', 'button');
    expect(buttonRef.current).toBe(button);
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('disables Button and sets aria-busy when loading is true', () => {
    const handleClick = vi.fn();
    render(
      <Button loading onClick={handleClick}>
        Submitting
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Submitting' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('renders Card and subcomponents with ref forwarding', () => {
    const cardRef = createRef<HTMLDivElement>();
    const titleRef = createRef<HTMLHeadingElement>();
    const descRef = createRef<HTMLParagraphElement>();

    render(
      <Card ref={cardRef} data-testid="card">
        <CardHeader>
          <CardTitle ref={titleRef}>Summary</CardTitle>
          <CardDescription ref={descRef}>Overview details</CardDescription>
        </CardHeader>
        <CardContent>Body copy</CardContent>
        <CardFooter>Footer actions</CardFooter>
      </Card>,
    );

    expect(cardRef.current).toBe(screen.getByTestId('card'));
    expect(titleRef.current?.tagName).toBe('H3');
    expect(descRef.current?.tagName).toBe('P');
    expect(screen.getByText('Body copy')).toBeInTheDocument();
    expect(screen.getByText('Footer actions')).toBeInTheDocument();
  });

  it('renders Input directly without wrapper div when leftIcon and rightAddon are omitted', () => {
    const inputRef = createRef<HTMLInputElement>();
    const { container } = render(
      <Input ref={inputRef} aria-label="Search catalog" placeholder="Search" />,
    );

    const input = screen.getByRole('textbox', { name: 'Search catalog' });
    expect(inputRef.current).toBe(input);
    expect(input.parentElement).toBe(container);
    expect(input).toHaveAttribute('type', 'text');
  });

  it('renders Input with leftIcon, rightAddon, and error state', () => {
    render(
      <Input
        aria-label="Amount"
        error
        leftIcon={<Search data-testid="left-icon" className="size-4" />}
        rightAddon={<span>VND</span>}
      />,
    );

    const input = screen.getByRole('textbox', { name: 'Amount' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    expect(screen.getByText('VND')).toBeInTheDocument();
  });
});
