import { useState, useEffect } from 'react';
import { Cloud, CloudOff, RotateCw, Trash2, ChevronDown, ChevronUp, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useOutbox } from '@/hooks/useOutbox';
import { discardItem, retryItem, flushOutbox, getLastSuccessfulSyncAt, subscribeConflicts } from '@/lib/offline/outbox';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';

function statusLabel(s: string): { label: string; color: string; Icon: typeof CheckCircle2 } {
  switch (s) {
    case 'queued': return { label: 'Saved locally', color: 'text-amber-600', Icon: CloudOff };
    case 'syncing': return { label: 'Syncing', color: 'text-blue-600', Icon: Loader2 };
    case 'synced': return { label: 'Synced', color: 'text-emerald-600', Icon: CheckCircle2 };
    case 'failed': return { label: 'Failed', color: 'text-red-600', Icon: AlertCircle };
    default: return { label: s, color: 'text-muted-foreground', Icon: CloudOff };
  }
}

export default function OfflineBanner() {
  const online = useOnlineStatus();
  const items = useOutbox();
  const [expanded, setExpanded] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    return subscribeConflicts((env) => {
      toast({
        title: 'Server already updated this',
        description: `${env.description} — your offline change was skipped because the server has a newer value. Refreshing...`,
      });
      // refetch the relevant market data so local cache reconciles to server
      if (env.marketId) {
        void queryClient.invalidateQueries({ predicate: (q) => {
          const k = q.queryKey;
          return Array.isArray(k) && k.some((part) => typeof part === 'string' && part.includes(env.marketId!));
        } });
      }
    });
  }, [toast]);

  const pending = items.filter((i) => i.status !== 'synced');
  const failed = items.filter((i) => i.status === 'failed');
  const conflicts = items.filter((i) => i.status === 'synced' && !!i.conflict);
  const showBanner = !online || pending.length > 0 || items.some((i) => i.status === 'synced');
  const lastSync = getLastSuccessfulSyncAt();

  if (!showBanner) return null;

  const headerColor = !online
    ? 'bg-amber-600'
    : failed.length > 0
      ? 'bg-red-600'
      : pending.length > 0
        ? 'bg-blue-600'
        : 'bg-emerald-600';

  const headerLabel = !online
    ? `Offline · ${pending.length} item${pending.length === 1 ? '' : 's'} waiting to sync`
    : pending.length > 0
      ? `${pending.length} item${pending.length === 1 ? '' : 's'} ${failed.length > 0 ? 'with errors' : 'syncing'}`
      : 'All changes synced';

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[90] shadow-lg"
      data-testid="offline-banner"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-white text-sm font-medium ${headerColor}`}
        data-testid="button-offline-banner-toggle"
      >
        <span className="flex items-center gap-2">
          {online ? <Cloud className="h-4 w-4" /> : <CloudOff className="h-4 w-4" />}
          <span data-testid="text-offline-status">{headerLabel}</span>
        </span>
        <span className="flex items-center gap-2">
          {online && pending.length > 0 && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); void flushOutbox(); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); void flushOutbox(); } }}
              className="inline-flex items-center gap-1 text-xs bg-white/20 hover:bg-white/30 rounded-full px-2 py-1 cursor-pointer"
              data-testid="button-sync-now"
            >
              <RotateCw className="h-3 w-3" /> Sync now
            </span>
          )}
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </span>
      </button>
      {expanded && (
        <div
          className="bg-white dark:bg-gray-900 border-t max-h-[40vh] overflow-y-auto"
          data-testid="sync-tray"
        >
          <div className="px-4 py-2 text-xs text-muted-foreground border-b flex items-center justify-between">
            <span data-testid="text-last-synced">
              {lastSync
                ? `Last synced ${new Date(lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : 'Not yet synced from this device'}
            </span>
            {conflicts.length > 0 && (
              <span className="text-amber-600" data-testid="text-conflicts">
                {conflicts.length} resolved by server
              </span>
            )}
          </div>
          {items.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground text-center">No changes to sync.</div>
          ) : (
            <ul className="divide-y">
              {items
                .slice()
                .sort((a, b) => b.createdAt - a.createdAt)
                .map((item) => {
                  const meta = statusLabel(item.status);
                  const Icon = meta.Icon;
                  return (
                    <li key={item.id} className="p-3 flex items-start gap-3" data-testid={`sync-item-${item.id}`}>
                      <Icon className={`h-4 w-4 mt-0.5 ${meta.color} ${item.status === 'syncing' ? 'animate-spin' : ''}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate" data-testid={`text-sync-desc-${item.id}`}>{item.description}</div>
                        <div className={`text-xs ${meta.color}`} data-testid={`text-sync-status-${item.id}`}>
                          {meta.label}
                          {item.attempts > 0 && item.status !== 'synced' ? ` · attempt ${item.attempts}` : ''}
                          {item.lastError ? ` · ${item.lastError}` : ''}
                          {item.conflict ? ` · ${item.conflict}` : ''}
                        </div>
                      </div>
                      {item.status === 'failed' && (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void retryItem(item.id)}
                            data-testid={`button-retry-${item.id}`}
                          >
                            <RotateCw className="h-3.5 w-3.5 mr-1" /> Retry
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void discardItem(item.id)}
                            data-testid={`button-discard-${item.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
