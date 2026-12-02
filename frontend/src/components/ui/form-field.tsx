import * as React from 'react';
import { cloneElement, isValidElement, useId } from 'react';
import { cn } from '@/lib/utils';

export interface FormFieldControlProps {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  required?: boolean;
}

export interface FormFieldProps {
  label: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  helperText?: React.ReactNode;
  error?: string;
  className?: string;
  children:
    | React.ReactElement<FormFieldControlProps>
    | ((
        props: Required<Pick<FormFieldControlProps, 'id'>> & FormFieldControlProps,
      ) => React.ReactNode);
}

export function FormField({
  label,
  htmlFor,
  required = false,
  helperText,
  error,
  className,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const childId = isValidElement(children)
    ? (children.props as FormFieldControlProps).id
    : undefined;
  const controlId = htmlFor ?? childId ?? generatedId;
  const helperId = `${controlId}-helper`;
  const errorId = `${controlId}-error`;

  const existingDescribedBy = isValidElement(children)
    ? children.props['aria-describedby']
    : undefined;

  const describedBy =
    [existingDescribedBy, helperText ? helperId : '', error ? errorId : '']
      .filter(Boolean)
      .join(' ') || undefined;

  const controlProps: Required<Pick<FormFieldControlProps, 'id'>> & FormFieldControlProps = {
    id: controlId,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : undefined,
    required: required || undefined,
  };

  let renderedControl: React.ReactNode;
  if (typeof children === 'function') {
    renderedControl = children(controlProps);
  } else if (isValidElement(children)) {
    renderedControl = cloneElement(children, {
      id: controlId,
      'aria-describedby': describedBy,
      'aria-invalid': error ? true : children.props['aria-invalid'],
      required: required || children.props.required || undefined,
    });
  } else {
    renderedControl = children;
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={controlId}
        className="text-sm font-medium leading-snug text-[var(--text-primary)]"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-[var(--color-danger)]">
            *
          </span>
        )}
      </label>
      {renderedControl}
      {helperText !== undefined && helperText !== null && (
        <p id={helperId} className="text-xs text-[var(--text-muted)]">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
