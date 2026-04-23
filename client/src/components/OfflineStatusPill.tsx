import { Cloud, CloudOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useOutboxForItem } from '@/hooks/useOutbox';

interface Props {
  /** id, tempId, or URL substring used to match this item in the outbox */
  matcher: string | null | undefined;
  /** Hide once synced+gone-from-queue. Default true. */
  hideWhenAbsent?: boolean;
  className?: string;
}

export default function OfflineStatusPill({ matcher, hideWhenAbsent = true, className }: Props) {
  const env = useOutboxForItem(matcher);
  if (!env) {
    if (hideWhenAbsent) return null;
    return null;
  }
  const base = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold';
  let cls = '';
  let label = '';
  let Icon = CloudOff;
  switch (env.status) {
    case 'queued':
      cls = 'bg-amber-50 text-amber-700 border border-amber-200';
      label = 'Saved locally';
      Icon = CloudOff;
      break;
    case 'syncing':
      cls = 'bg-blue-50 text-blue-700 border border-blue-200';
      label = 'Syncing';
      Icon = Loader2;
      break;
    case 'synced':
      if (env.conflict) {
        cls = 'bg-amber-50 text-amber-700 border border-amber-200';
        label = 'Server kept its value';
        Icon = AlertCircle;
      } else {
        cls = 'bg-emerald-50 text-emerald-700 border border-emerald-200';
        label = 'Synced';
        Icon = CheckCircle2;
      }
      break;
    case 'failed':
      cls = 'bg-red-50 text-red-700 border border-red-200';
      label = 'Failed';
      Icon = AlertCircle;
      break;
  }
  return (
    <span className={`${base} ${cls} ${className ?? ''}`} data-testid={`pill-offline-${env.id}`}>
      <Icon className={`h-3 w-3 ${env.status === 'syncing' ? 'animate-spin' : ''}`} />
      {label}
    </span>
  );
}
