import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { minEndDateTime } from '../../../utils/date-time';
import { Input } from '../../ui/input';

type Props = {
  value: string;
  startTime: string;
  endTime: string;
  onChange: (value: string) => void;
  required?: boolean;
};

export default function ConsignmentDeadlineField({
  value,
  startTime,
  endTime,
  onChange,
  required = false,
}: Props) {
  const { t } = useTranslation('admin');
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  const deadline = new Date(value).getTime();
  const hasSchedule = Number.isFinite(start) && Number.isFinite(end) && end > start;
  const min = minEndDateTime(startTime);
  const latest = new Date(end - 60_000);
  const max = Number.isFinite(end)
    ? new Date(latest.getTime() - latest.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
    : undefined;
  const hasAvailableTime = hasSchedule && !!min && !!max && min <= max;
  const error =
    value && (!hasSchedule || !Number.isFinite(deadline) || deadline <= start || deadline >= end)
      ? t('auctions.create.errDeadline')
      : '';

  useEffect(() => {
    input.current?.setCustomValidity(error);
  }, [error]);

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs font-medium text-[var(--text-primary)]">
        {t('auctions.create.deadline.label')}{' '}
        {required ? (
          <span className="text-rose-600 dark:text-rose-400">*</span>
        ) : (
          <span className="font-normal text-[var(--text-muted)]">
            {t('auctions.create.deadline.optional')}
          </span>
        )}
      </label>
      <Input
        ref={input}
        id={id}
        name="consignmentDeadline"
        type="datetime-local"
        step={60}
        required={required}
        value={value}
        min={min}
        max={max}
        disabled={!hasAvailableTime}
        error={!!error}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={!!error}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
        className="tabular-nums"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--color-primary)] hover:underline sm:min-h-8"
        >
          {t('auctions.create.deadline.clear')}
        </button>
      )}
      <p id={`${id}-hint`} className="text-xs text-[var(--text-muted)]">
        {!hasSchedule
          ? t('auctions.create.deadline.hintNoSchedule')
          : !hasAvailableTime
            ? t('auctions.create.deadline.hintTooShort')
            : t('auctions.create.deadline.hintValid')}
      </p>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
