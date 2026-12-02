import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox, FormField, Input, Radio, Select, Switch, Textarea } from '../index';

const ARIA_DESCRIBED_BY = 'aria-describedby';

describe('Form control primitives', () => {
  it('wires FormField label, required asterisk, helperText, and error alert to child element', () => {
    render(
      <FormField
        label="Email address"
        required
        helperText="We never share your email."
        error="Invalid email"
      >
        <Input type="email" />
      </FormField>,
    );

    const input = screen.getByLabelText(/Email address/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    const describedBy = input.getAttribute(ARIA_DESCRIBED_BY) ?? '';
    expect(describedBy).toContain('-helper');
    expect(describedBy).toContain('-error');
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email');
  });

  it('supports FormField render-prop children', () => {
    render(
      <FormField label="Store code" helperText="Alphanumeric">
        {(fieldProps) => <Input {...fieldProps} />}
      </FormField>,
    );

    const input = screen.getByLabelText('Store code');
    expect(input).toHaveAttribute(ARIA_DESCRIBED_BY, `${input.id}-helper`);
  });

  it('renders Textarea with default rows, error state, typing, and ref', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="Description" error />);

    const textarea = screen.getByRole('textbox', { name: 'Description' });
    expect(ref.current).toBe(textarea);
    expect(textarea).toHaveAttribute('rows', '3');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');

    await user.type(textarea, 'Handcrafted camera');
    expect(textarea).toHaveValue('Handcrafted camera');
  });

  it('renders Select with options, placeholder, error state, and change event', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLSelectElement>();
    const handleChange = vi.fn();

    render(
      <Select
        ref={ref}
        aria-label="Category"
        placeholder="Choose category"
        defaultValue=""
        error
        onChange={handleChange}
        options={[
          { value: 'tech', label: 'Technology' },
          { value: 'watch', label: 'Watches' },
        ]}
      />,
    );

    const select = screen.getByRole('combobox', { name: 'Category' });
    expect(ref.current).toBe(select);
    expect(select).toHaveAttribute('aria-invalid', 'true');
    await user.selectOptions(select, 'watch');
    expect(select).toHaveValue('watch');
    expect(handleChange).toHaveBeenCalled();
  });

  it('syncs Checkbox indeterminate state, label click, and ref', () => {
    const ref = createRef<HTMLInputElement>();
    const { rerender } = render(
      <Checkbox ref={ref} label="Select all" description="Includes archived items" indeterminate />,
    );

    const checkbox = screen.getByRole('checkbox', { name: /Select all/ }) as HTMLInputElement;
    expect(ref.current).toBe(checkbox);
    expect(checkbox.indeterminate).toBe(true);
    expect(screen.getByText('Includes archived items')).toBeInTheDocument();

    rerender(<Checkbox ref={ref} label="Select all" indeterminate={false} />);
    expect(checkbox.indeterminate).toBe(false);

    fireEvent.click(screen.getByText('Select all'));
    expect(checkbox.checked).toBe(true);
  });

  it('toggles Switch via click and keyboard and blocks when disabled', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    const { rerender } = render(
      <Switch
        checked={false}
        onCheckedChange={onCheckedChange}
        label="Enable live alerts"
        description="Browser notifications"
      />,
    );

    const switchButton = screen.getByRole('switch', { name: 'Enable live alerts' });
    expect(switchButton).toHaveAttribute('aria-checked', 'false');

    await user.click(switchButton);
    expect(onCheckedChange).toHaveBeenCalledWith(true);

    switchButton.focus();
    await user.keyboard(' ');
    expect(onCheckedChange).toHaveBeenCalledTimes(2);

    rerender(
      <Switch
        checked={true}
        disabled
        onCheckedChange={onCheckedChange}
        label="Enable live alerts"
      />,
    );
    expect(switchButton).toHaveAttribute('aria-checked', 'true');
    await user.click(switchButton);
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it('supports mutually exclusive Radio selection and ref forwarding', () => {
    const radioRef = createRef<HTMLInputElement>();
    render(
      <fieldset>
        <legend>Shipping speed</legend>
        <Radio ref={radioRef} name="speed" value="standard" label="Standard" defaultChecked />
        <Radio name="speed" value="express" label="Express" description="Next business day" />
      </fieldset>,
    );

    const standard = screen.getByRole('radio', { name: 'Standard' }) as HTMLInputElement;
    const express = screen.getByRole('radio', { name: /Express/ }) as HTMLInputElement;
    expect(radioRef.current).toBe(standard);
    expect(standard.checked).toBe(true);
    expect(express.checked).toBe(false);

    fireEvent.click(express);
    expect(standard.checked).toBe(false);
    expect(express.checked).toBe(true);
  });

  it('associates FormField label with explicit child id when htmlFor is omitted', () => {
    render(
      <FormField label="Custom Email" helperText="Use your account email">
        <Input id="my-custom-email" type="email" />
      </FormField>,
    );

    const input = screen.getByLabelText('Custom Email');
    expect(input).toHaveAttribute('id', 'my-custom-email');
    expect(input).toHaveAttribute(ARIA_DESCRIBED_BY, 'my-custom-email-helper');
  });

  it('preserves existing child aria-describedby and supports Checkbox inside FormField', () => {
    render(
      <div>
        <span id="external-email-note">Required for receipts</span>
        <FormField label="Billing Email" helperText="Must be verified" error="Invalid format">
          <Input id="billing-email" aria-describedby="external-email-note" />
        </FormField>
        <FormField label="Receive alerts" helperText="Order status updates">
          <Checkbox id="alerts-checkbox" description="Sent once per order" />
        </FormField>
      </div>,
    );

    const billingInput = screen.getByLabelText('Billing Email');
    expect(billingInput).toHaveAttribute(
      ARIA_DESCRIBED_BY,
      'external-email-note billing-email-helper billing-email-error',
    );

    const alertsCheckbox = screen.getByRole('checkbox', { name: 'Receive alerts' });
    expect(alertsCheckbox).toHaveAttribute('id', 'alerts-checkbox');
    expect(alertsCheckbox).toHaveAttribute(
      ARIA_DESCRIBED_BY,
      'alerts-checkbox-helper alerts-checkbox-description',
    );
  });

  it('keeps FormField htmlFor and child id synchronized when both are provided', () => {
    render(
      <FormField label="Override Label" htmlFor="outer-id" helperText="Synchronized hint">
        <Input id="inner-id" />
      </FormField>,
    );

    const input = screen.getByLabelText('Override Label');
    expect(input).toHaveAttribute('id', 'outer-id');
    expect(input).toHaveAttribute(ARIA_DESCRIBED_BY, 'outer-id-helper');
  });
});
