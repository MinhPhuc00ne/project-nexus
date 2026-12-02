import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import ConfirmDialog from '../ConfirmDialog';

describe('ConfirmDialog', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('returns null when open is false', () => {
    const { container } = render(
      <ConfirmDialog
        open={false}
        onOpenChange={vi.fn()}
        title="Delete item"
        description="This action cannot be undone."
        onConfirm={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders accessible title, description, and default labels', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Delete address"
        description="Remove this shipping address from your account."
        onConfirm={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Delete address' });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAccessibleDescription('Remove this shipping address from your account.');

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(buttons[1]).toHaveTextContent('Cancel');
    expect(buttons[2]).toHaveTextContent('Confirm');
  });

  it('supports custom labels and destructive variant', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Remove product"
        description="Product will be permanently deleted."
        confirmLabel="Remove"
        cancelLabel="Keep"
        variant="destructive"
        onConfirm={vi.fn()}
      />,
    );

    const keepBtn = screen.getByRole('button', { name: 'Keep' });
    const removeBtn = screen.getByRole('button', { name: 'Remove' });
    expect(keepBtn).toBeInTheDocument();
    expect(removeBtn).toHaveClass('bg-[var(--color-danger)]');
  });

  it('closes on Cancel, close button, Escape, and overlay mouseDown when not busy', () => {
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Confirm action"
        description="Proceed with this change?"
        onConfirm={vi.fn()}
      />,
    );

    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[0]);
    fireEvent.click(buttons[1]);
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement!);

    expect(onOpenChange).toHaveBeenCalledTimes(4);
    expect(onOpenChange).toHaveBeenNthCalledWith(1, false);
    expect(onOpenChange).toHaveBeenNthCalledWith(2, false);
    expect(onOpenChange).toHaveBeenNthCalledWith(3, false);
    expect(onOpenChange).toHaveBeenNthCalledWith(4, false);
  });

  it('prevents confirm and dismissal while loading is true', () => {
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        loading
        onOpenChange={onOpenChange}
        title="Processing request"
        description="Please wait."
        confirmLabel="Submit"
        cancelLabel="Cancel"
        onConfirm={onConfirm}
      />,
    );

    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    const confirmBtn = screen.getByRole('button', { name: 'Submit' });
    expect(cancelBtn).toBeDisabled();
    expect(confirmBtn).toBeDisabled();
    expect(confirmBtn).toHaveAttribute('aria-busy', 'true');

    fireEvent.click(confirmBtn);
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement!);

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('locks against double-submit while async onConfirm promise is pending', async () => {
    let resolveConfirm!: () => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        }),
    );

    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Place order"
        description="Confirm your order submission."
        onConfirm={onConfirm}
      />,
    );

    const confirmBtn = screen.getByRole('button', { name: 'Confirm' });
    fireEvent.click(confirmBtn);
    fireEvent.click(confirmBtn);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(confirmBtn).toBeDisabled();
    expect(confirmBtn).toHaveAttribute('aria-busy', 'true');

    await act(async () => {
      resolveConfirm();
    });

    expect(confirmBtn).toBeEnabled();
    expect(confirmBtn).not.toHaveAttribute('aria-busy');
  });

  it('resets pending state and re-enables confirm and dismissal when onConfirm rejects', async () => {
    const onOpenChange = vi.fn();
    const onConfirm = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network fail'))
      .mockResolvedValueOnce(undefined);

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete item"
        description="This action cannot be undone."
        onConfirm={onConfirm}
      />,
    );

    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    const confirmBtn = screen.getByRole('button', { name: 'Confirm' });

    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(confirmBtn).toBeEnabled();
    });
    expect(confirmBtn).not.toHaveAttribute('aria-busy');
    expect(cancelBtn).toBeEnabled();
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement!);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange).toHaveBeenNthCalledWith(1, false);
    expect(onOpenChange).toHaveBeenNthCalledWith(2, false);

    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(2);
    });
    expect(confirmBtn).toBeEnabled();
  });
});
