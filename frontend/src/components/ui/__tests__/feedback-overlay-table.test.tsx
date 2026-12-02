import { createRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PackageSearch } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import {
  Badge,
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../index';

function DialogHarness({
  closeOnEsc = true,
  closeOnOverlay = true,
}: {
  closeOnEsc?: boolean;
  closeOnOverlay?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open Dialog
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        closeOnEsc={closeOnEsc}
        closeOnOverlay={closeOnOverlay}
      >
        <DialogHeader>
          <DialogTitle>Confirm Removal</DialogTitle>
          <DialogDescription>This action cannot be undone.</DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          <input aria-label="Confirmation note" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={() => setOpen(false)}>
            Remove
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

describe('Badge, Skeleton, EmptyState, Table, and Dialog primitives', () => {
  it('renders Badge variants and sizes with ref', () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <Badge ref={ref} variant="success" size="md">
        Leading
      </Badge>,
    );

    const badge = screen.getByText('Leading');
    expect(ref.current).toBe(badge);
  });

  it('renders Skeleton single and multi-line variants with aria-hidden', () => {
    const { container } = render(
      <div>
        <Skeleton variant="circular" data-testid="avatar-skel" />
        <Skeleton variant="text" lines={3} data-testid="lines-skel" />
      </div>,
    );

    expect(screen.getByTestId('avatar-skel')).toHaveAttribute('aria-hidden', 'true');
    const linesContainer = screen.getByTestId('lines-skel');
    expect(linesContainer).toHaveAttribute('aria-hidden', 'true');
    expect(linesContainer.children).toHaveLength(3);
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThanOrEqual(2);
  });

  it('renders EmptyState with icon, title, description, and action', () => {
    render(
      <EmptyState
        icon={<PackageSearch data-testid="empty-icon" className="size-6" />}
        title="No orders yet"
        description="Explore verified shops to place your first order."
        action={<Button>Browse catalog</Button>}
      />,
    );

    expect(screen.getByTestId('empty-icon')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No orders yet' })).toBeInTheDocument();
    expect(
      screen.getByText('Explore verified shops to place your first order.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Browse catalog' })).toBeInTheDocument();
  });

  it('renders Table with accessible scroll region, headers, cells, and ref forwarding', () => {
    const tableRef = createRef<HTMLTableElement>();
    render(
      <Table ref={tableRef} regionLabel="Orders table">
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>#NX-1001</TableCell>
            <TableCell>Delivered</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    const region = screen.getByRole('region', { name: 'Orders table' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region.className).toContain('overflow-x-auto');
    expect(tableRef.current?.tagName).toBe('TABLE');
    expect(screen.getByRole('columnheader', { name: 'Order' })).toHaveAttribute('scope', 'col');
    expect(screen.getByRole('cell', { name: '#NX-1001' })).toBeInTheDocument();
  });

  it('portals Dialog, links ARIA, locks body scroll, traps focus, and restores focus', async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const trigger = screen.getByRole('button', { name: 'Open Dialog' });
    trigger.focus();
    await user.click(trigger);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.parentElement?.parentElement).toBe(document.body);
    expect(document.body.style.overflow).toBe('hidden');

    const title = screen.getByRole('heading', { name: 'Confirm Removal' });
    const desc = screen.getByText('This action cannot be undone.');
    expect(dialog).toHaveAttribute('aria-labelledby', title.id);
    expect(dialog).toHaveAttribute('aria-describedby', desc.id);

    const closeBtn = screen.getByRole('button', { name: 'Close' });
    const removeBtn = screen.getByRole('button', { name: 'Remove' });
    removeBtn.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(removeBtn);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);
  });

  it('respects closeOnEsc and closeOnOverlay flags on Dialog', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog
        open
        onOpenChange={onOpenChange}
        closeOnEsc={false}
        closeOnOverlay={false}
        aria-label="Locked modal"
      >
        <div>Body</div>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Locked modal' });
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.mouseDown(dialog.parentElement!);
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('closes only the topmost nested Dialog on Escape and keeps focus trapped in the topmost Dialog', async () => {
    const user = userEvent.setup();

    function NestedDialogHarness() {
      const [outerOpen, setOuterOpen] = useState(false);
      const [innerOpen, setInnerOpen] = useState(false);

      return (
        <div>
          <Button onClick={() => setOuterOpen(true)}>Launch Outer</Button>
          <Dialog open={outerOpen} onOpenChange={setOuterOpen}>
            <DialogHeader>
              <DialogTitle>Outer Dialog</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <Button onClick={() => setInnerOpen(true)}>Open Inner</Button>
            </div>
            <Dialog open={innerOpen} onOpenChange={setInnerOpen}>
              <DialogHeader>
                <DialogTitle>Inner Dialog</DialogTitle>
              </DialogHeader>
              <div className="px-6 py-4">
                <Button>Inner Action</Button>
              </div>
            </Dialog>
          </Dialog>
        </div>
      );
    }

    render(<NestedDialogHarness />);

    const launchOuterBtn = screen.getByRole('button', { name: 'Launch Outer' });
    launchOuterBtn.focus();
    await user.click(launchOuterBtn);

    const openInnerBtn = screen.getByRole('button', { name: 'Open Inner' });
    openInnerBtn.focus();
    await user.click(openInnerBtn);

    expect(screen.getByRole('heading', { name: 'Outer Dialog' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Inner Dialog' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    const innerActionBtn = screen.getByRole('button', { name: 'Inner Action' });
    innerActionBtn.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).not.toBe(openInnerBtn);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Inner Dialog' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Outer Dialog' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.activeElement).toBe(openInnerBtn);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Outer Dialog' })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(launchOuterBtn);
  });

  it('syncs custom id values from DialogTitle and DialogDescription to ARIA attributes', () => {
    render(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogHeader>
          <DialogTitle id="custom-title">Custom Title</DialogTitle>
          <DialogDescription id="custom-desc">Custom Description</DialogDescription>
        </DialogHeader>
        <div>Body</div>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-labelledby', 'custom-title');
    expect(dialog).toHaveAttribute('aria-describedby', 'custom-desc');
    expect(document.getElementById('custom-title')).toHaveTextContent('Custom Title');
    expect(document.getElementById('custom-desc')).toHaveTextContent('Custom Description');
  });

  it('preserves React autoFocus on a child Input inside Dialog and restores focus on close', async () => {
    const user = userEvent.setup();

    function AutoFocusDialogHarness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <Button onClick={() => setOpen(true)}>Launch Modal</Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogHeader>
              <DialogTitle>Search Modal</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <Input aria-label="Focused query" autoFocus />
            </div>
          </Dialog>
        </div>
      );
    }

    render(<AutoFocusDialogHarness />);

    const trigger = screen.getByRole('button', { name: 'Launch Modal' });
    trigger.focus();
    await user.click(trigger);

    const input = screen.getByLabelText('Focused query');
    expect(document.activeElement).toBe(input);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it('reclaims focus inside outer Dialog and clamps Tab when same-commit nested Dialog closes', async () => {
    const user = userEvent.setup();

    function SameCommitNestedHarness() {
      const [outerOpen, setOuterOpen] = useState(false);
      const [innerOpen, setInnerOpen] = useState(false);

      return (
        <div>
          <Button
            onClick={() => {
              setOuterOpen(true);
              setInnerOpen(true);
            }}
          >
            Open Both
          </Button>
          <Dialog open={outerOpen} onOpenChange={setOuterOpen}>
            <DialogHeader>
              <DialogTitle>Same-Commit Outer</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <Button>Outer Action</Button>
            </div>
            <Dialog open={innerOpen} onOpenChange={setInnerOpen}>
              <DialogHeader>
                <DialogTitle>Same-Commit Inner</DialogTitle>
              </DialogHeader>
              <div className="px-6 py-4">
                <Button>Inner Confirm</Button>
              </div>
            </Dialog>
          </Dialog>
        </div>
      );
    }

    render(<SameCommitNestedHarness />);

    const openBothBtn = screen.getByRole('button', { name: 'Open Both' });
    openBothBtn.focus();
    await user.click(openBothBtn);

    expect(screen.getByRole('heading', { name: 'Same-Commit Outer' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Same-Commit Inner' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Same-Commit Inner' })).not.toBeInTheDocument();
    const outerDialog = screen.getByRole('dialog', { name: 'Same-Commit Outer' });
    expect(outerDialog.contains(document.activeElement)).toBe(true);

    openBothBtn.focus();
    expect(outerDialog.contains(document.activeElement)).toBe(false);
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(outerDialog.contains(document.activeElement)).toBe(true);

    openBothBtn.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Outer Action' }));

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(openBothBtn);
  });

  it('closes chronologically latest root sibling Dialog before older nested Dialog on Escape', async () => {
    const user = userEvent.setup();

    function MixedStackHarness() {
      const [outerOpen, setOuterOpen] = useState(false);
      const [innerOpen, setInnerOpen] = useState(false);
      const [siblingOpen, setSiblingOpen] = useState(false);

      return (
        <div>
          <Button onClick={() => setOuterOpen(true)}>Open Outer A</Button>
          <Dialog open={outerOpen} onOpenChange={setOuterOpen}>
            <DialogHeader>
              <DialogTitle>Mixed Outer A</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <Button onClick={() => setInnerOpen(true)}>Open Inner B</Button>
            </div>
            <Dialog open={innerOpen} onOpenChange={setInnerOpen}>
              <DialogHeader>
                <DialogTitle>Mixed Inner B</DialogTitle>
              </DialogHeader>
              <div className="px-6 py-4">
                <Button onClick={() => setSiblingOpen(true)}>Open Global C</Button>
              </div>
            </Dialog>
          </Dialog>
          <Dialog open={siblingOpen} onOpenChange={setSiblingOpen}>
            <DialogHeader>
              <DialogTitle>Global Sibling C</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <Button>Sibling Action</Button>
            </div>
          </Dialog>
        </div>
      );
    }

    render(<MixedStackHarness />);

    await user.click(screen.getByRole('button', { name: 'Open Outer A' }));
    await user.click(screen.getByRole('button', { name: 'Open Inner B' }));
    await user.click(screen.getByRole('button', { name: 'Open Global C' }));

    expect(screen.getByRole('heading', { name: 'Mixed Outer A' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mixed Inner B' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Global Sibling C' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Global Sibling C' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mixed Inner B' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mixed Outer A' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Mixed Inner B' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mixed Outer A' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });
});
