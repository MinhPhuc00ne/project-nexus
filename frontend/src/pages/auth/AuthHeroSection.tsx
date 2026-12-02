import { useTranslation } from 'react-i18next';
import { Rotate3d, CheckCircle, ShieldAlert, SquareCheckBig, Shield } from 'lucide-react';
import { formatCurrency } from '../../i18n/formatters';

export default function AuthHeroSection() {
  const { t, i18n } = useTranslation('auth');
  return (
    <div className="col-span-7 flex flex-col justify-center max-[1024px]:col-span-full max-[1024px]:min-w-0">
      <div className="mb-8">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 px-3.5 py-1.5">
          <div className="h-2 w-2 rounded-full bg-[var(--color-primary)]" aria-hidden="true" />
          <span className="text-xs font-bold tracking-wide text-[var(--color-primary)] uppercase">
            {t('hero.badge')}
          </span>
        </div>
        <h1 className="mb-4 text-[2.75rem] leading-[1.15] font-black text-[var(--text-primary)] max-[768px]:text-[2rem]">
          {t('hero.titleLine1')}
          <br />
          <span className="text-[var(--color-primary)]">{t('hero.titleLine2')}</span>
        </h1>
        <p className="max-w-[36rem] text-base leading-relaxed text-[var(--text-secondary)]">
          {t('hero.subtitle')}
        </p>
      </div>

      <div className="mb-10 flex overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-md dark:shadow-none max-[768px]:flex-col">
        <div className="relative flex min-h-[250px] w-[40%] flex-col items-center justify-between overflow-hidden bg-[#0b1329] p-5 text-center max-[768px]:w-full">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,145,178,0.25)_0%,rgba(15,23,42,0.8)_60%,#0b1329_100%)]" />

          <div className="relative z-10 flex w-full items-center justify-between">
            <span className="flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
              {t('hero.live')}
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 [animation:pulse-glow_2s_cubic-bezier(0.4,0,0.6,1)_infinite] motion-reduce:[animation:none]" />{' '}
              {t('hero.liveBid')}
            </span>
          </div>

          <div className="relative z-10 my-auto py-2">
            <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-500/35 [animation:rotate-360_20s_linear_infinite] motion-reduce:[animation:none]" />
              <div className="absolute inset-2 rounded-full border border-cyan-400/50" />
              <div className="absolute inset-4 rounded-full border-2 border-indigo-500/40" />
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.6)]">
                <div className="h-3 w-3 rounded-full bg-cyan-400" />
              </div>
            </div>
          </div>

          <div className="relative z-10 w-full">
            <p className="mb-1 text-xs font-medium text-slate-400">{t('hero.sampleModelLabel')}</p>
            <p className="text-xs font-medium text-white">
              {t('hero.currentPriceLabel')}{' '}
              <span className="text-sm font-bold text-cyan-400 tabular-nums">
                {formatCurrency(128500000, i18n.language)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex w-[60%] flex-col justify-between p-6 max-[768px]:w-full">
          <div>
            <div className="mb-2 flex items-start justify-between gap-2">
              <span className="rounded bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[var(--color-primary)] uppercase">
                {t('hero.vipSession')}
              </span>
              <span className="text-xs font-medium text-[var(--text-muted)] [&_strong]:tabular-nums [&_strong]:text-[var(--text-secondary)]">
                {t('hero.codeLabel')} <strong>#NX-9982</strong>
              </span>
            </div>

            <h2 className="mb-2 text-lg leading-[1.35] font-bold text-[var(--text-primary)]">
              {t('hero.sampleTitle')}
            </h2>

            <p className="mb-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t('hero.sampleDesc')}
            </p>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-2 min-[420px]:grid-cols-3">
            <div className="text-center">
              <p className="mb-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                {t('hero.bidsLabel')}
              </p>
              <p className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                {t('hero.bidsValue')}
              </p>
            </div>
            <div className="text-center min-[420px]:border-x min-[420px]:border-[var(--border-default)]">
              <p className="mb-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                {t('hero.remainingLabel')}
              </p>
              <p className="text-sm font-bold text-[var(--color-primary)] tabular-nums">
                {t('hero.remainingValue')}
              </p>
            </div>
            <div className="text-center">
              <p className="mb-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                {t('hero.depositLabel')}
              </p>
              <p className="text-xs font-bold tabular-nums text-[var(--color-success)]">
                {t('hero.depositValue')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-primary)]">
            <CheckCircle
              className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]"
              aria-hidden="true"
            />
            <span>{t('hero.loginPrompt')}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 max-[768px]:grid-cols-1">
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-sm dark:shadow-none">
          <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <Rotate3d className="h-4 w-4" aria-hidden="true" />
          </div>
          <h3 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
            {t('hero.feature1Title')}
          </h3>
          <p className="text-xs leading-normal text-[var(--text-secondary)]">
            {t('hero.feature1Desc')}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-sm dark:shadow-none">
          <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10 text-[var(--color-danger)]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          </div>
          <h3 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
            {t('hero.feature2Title')}
          </h3>
          <p className="text-xs leading-normal text-[var(--text-secondary)]">
            {t('hero.feature2Desc')}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-sm dark:shadow-none">
          <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-[var(--color-success)]">
            <SquareCheckBig className="h-4 w-4" aria-hidden="true" />
          </div>
          <h3 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
            {t('hero.feature3Title')}
          </h3>
          <p className="text-xs leading-normal text-[var(--text-secondary)]">
            {t('hero.feature3Desc')}
          </p>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Shield className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
        <span>{t('hero.sslFooter')}</span>
      </div>
    </div>
  );
}
