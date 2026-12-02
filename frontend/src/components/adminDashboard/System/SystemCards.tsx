import type { HealthCheck } from '@nexus/contracts';
import { Server, ScrollText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../../i18n/config';
import { Badge, Panel } from '../shared/AdminUI';

function probeTone(status?: 'ok' | 'degraded' | 'down'): 'green' | 'amber' | 'red' {
  if (status === 'ok') return 'green';
  if (status === 'degraded') return 'amber';
  return 'red';
}

export function SystemHealthBreakdown({ health }: { health?: HealthCheck }) {
  const { t, i18n } = useTranslation('admin');
  const formatProbeStatus = (status?: string) =>
    status
      ? t(`system.probeStatuses.${status}`, { defaultValue: status })
      : t('system.statusUnknown');
  const updatedLabel = health
    ? t('system.updatedAt', {
        time: new Date(health.timestamp).toLocaleTimeString(getIntlLocale(i18n.language)),
      })
    : undefined;

  return (
    <Panel
      title={t('system.logistics.title')}
      subtitle={updatedLabel}
      icon={<Server size={19} aria-hidden="true" />}
    >
      <div className="space-y-3 rounded-lg bg-[var(--bg-elevated)] p-3 text-xs">
        <div className="flex justify-between gap-2">
          <span className="text-[var(--text-secondary)]">{t('system.services.database')}</span>
          <Badge tone={probeTone(health?.db.status)}>
            {formatProbeStatus(health?.db.status)}
            {health?.db.latencyMs !== undefined ? ` · ${health.db.latencyMs}ms` : ''}
          </Badge>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[var(--text-secondary)]">{t('system.services.cache')}</span>
          <Badge tone={probeTone(health?.redis.status)}>
            {formatProbeStatus(health?.redis.status)}
            {health?.redis.latencyMs !== undefined ? ` · ${health.redis.latencyMs}ms` : ''}
          </Badge>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[var(--text-secondary)]">{t('system.services.liveMessaging')}</span>
          <Badge tone={health ? 'green' : 'gray'}>
            {health
              ? t('system.connectedClients', { count: health.sockets.connectedClients })
              : t('system.statusUnknown')}
          </Badge>
        </div>
      </div>
    </Panel>
  );
}

export function SystemRuntimeCard({ health }: { health?: HealthCheck }) {
  const { t, i18n } = useTranslation('admin');
  const formatProbeStatus = (status?: string) =>
    status
      ? t(`system.probeStatuses.${status}`, { defaultValue: status })
      : t('system.statusUnknown');
  const updatedLabel = health
    ? t('system.updatedAt', {
        time: new Date(health.timestamp).toLocaleTimeString(getIntlLocale(i18n.language)),
      })
    : undefined;

  return (
    <Panel
      title={t('system.events.title')}
      subtitle={updatedLabel}
      icon={<ScrollText size={19} aria-hidden="true" />}
    >
      <div className="space-y-2 rounded-lg bg-[var(--bg-elevated)] p-3 text-xs">
        <div className="flex justify-between gap-2">
          <span className="text-[var(--text-secondary)]">{t('system.uptime')}</span>
          <Badge tone={health ? 'green' : 'gray'}>
            {health ? `${Math.floor(health.uptimeSeconds)}s` : t('system.statusUnknown')}
          </Badge>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[var(--text-secondary)]">{t('system.overallStatus')}</span>
          <Badge tone={probeTone(health?.status)}>{formatProbeStatus(health?.status)}</Badge>
        </div>
      </div>
    </Panel>
  );
}
