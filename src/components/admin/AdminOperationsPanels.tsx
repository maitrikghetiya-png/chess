import { useState, type FormEvent } from 'react';
import {
  FileText,
  Megaphone,
  Settings,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { AdminOverviewSnapshot } from '../../services/tournamentApi';
import {
  createAnnouncementApi,
  deleteAnnouncementApi,
  saveTournamentSettingsApi,
  updateAnnouncementApi,
} from '../../services/tournamentApi';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../ui';

interface PanelCommonProps {
  overview: AdminOverviewSnapshot;
  accessToken: string;
  isAdmin: boolean;
  onSuccess: (message: string) => Promise<void>;
  onError: (message: string) => void;
}

export function AdminAnnouncementsPanel({
  overview,
  accessToken,
  isAdmin,
  onSuccess,
  onError,
}: PanelCommonProps) {
  const tournamentId = overview.tournament?.id ?? '';
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Notice');
  const [summary, setSummary] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [busy, setBusy] = useState(false);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!tournamentId) {
      onError('Initialize tournament settings first.');
      return;
    }
    setBusy(true);
    try {
      await createAnnouncementApi(
        { tournamentId, title, summary, category, isPinned, isPublished },
        accessToken,
      );
      setTitle('');
      setSummary('');
      await onSuccess('Announcement saved.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save announcement.');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePublish = async (id: string, currentPublished: boolean) => {
    setBusy(true);
    try {
      await updateAnnouncementApi(
        { announcementId: id, isPublished: !currentPublished },
        accessToken,
      );
      await onSuccess(!currentPublished ? 'Announcement published.' : 'Announcement unpublished.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update announcement.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    try {
      await deleteAnnouncementApi(id, accessToken);
      await onSuccess('Announcement deleted.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete announcement.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {!isAdmin && (
        <Card surface="muted" padding="sm" elevation="flat">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <ShieldAlert className="h-4 w-4 text-gold shrink-0" aria-hidden="true" />
            <span>Read-only view: Only full Administrators can publish announcements.</span>
          </div>
        </Card>
      )}

      {isAdmin && (
        <Card padding="lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>Create Tournament Bulletin</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink-muted mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Round 1 Reporting Time & Board Allocation"
                    className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Bulletin Summary
                </label>
                <textarea
                  rows={3}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-lg border border-border-hairline bg-canvas p-3 text-sm text-ink"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-5 text-xs font-medium text-ink">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                    />
                    <span>Publish immediately</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPinned}
                      onChange={(e) => setIsPinned(e.target.checked)}
                    />
                    <span>Pin to top</span>
                  </label>
                </div>

                <Button type="submit" variant="primary" size="md" disabled={busy || !tournamentId}>
                  {busy ? 'Saving...' : 'Save Announcement'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {overview.allAnnouncements.map((item) => (
          <Card key={item.id} padding="md">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={item.isPublished ? 'gold' : 'neutral'}>
                    {item.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                  <Badge variant="outline">{item.category}</Badge>
                </div>
                <h3 className="font-display text-base font-bold text-ink">{item.title}</h3>
                <p className="text-xs text-ink-muted">{item.summary}</p>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => handleTogglePublish(item.id, item.isPublished)}
                  >
                    {item.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete
                  </Button>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminSettingsPanel({
  overview,
  accessToken,
  isAdmin,
  onSuccess,
  onError,
}: PanelCommonProps) {
  const current = overview.tournament;
  const [title, setTitle] = useState(
    current?.title ?? 'QUAD AI Internal Chess Championship 2026',
  );
  const [tagline, setTagline] = useState(current?.tagline ?? 'THINK. PLAY. WIN.');
  const [season, setSeason] = useState(current?.season ?? '2026');
  const [status, setStatus] = useState<
    'setup' | 'registration' | 'group_stage' | 'knockout_stage' | 'completed'
  >((current?.status as 'setup') ?? 'setup');
  const [startDate, setStartDate] = useState(current?.startDate ?? '');
  const [venue, setVenue] = useState(current?.venue ?? '');
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveTournamentSettingsApi(
        {
          tournamentId: current?.id ?? null,
          title,
          tagline,
          season,
          status,
          startDate: startDate.trim() || null,
          venue: venue.trim() || null,
        },
        accessToken,
      );
      await onSuccess('Tournament settings saved and Groups A–D synchronized.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save tournament settings.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card padding="lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-gold" aria-hidden="true" />
          <span>Tournament Configuration</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {!isAdmin && (
          <div className="mb-4 flex items-center gap-2 text-xs text-ink-muted rounded-lg bg-surface-muted p-3">
            <ShieldAlert className="h-4 w-4 text-gold shrink-0" aria-hidden="true" />
            <span>Only full Administrators can alter tournament settings.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Tournament Title
            </label>
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Tagline
            </label>
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Season
            </label>
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Tournament Stage
            </label>
            <select
              disabled={!isAdmin}
              value={status}
              onChange={(e) =>
                setStatus(
                  e.target.value as
                    | 'setup'
                    | 'registration'
                    | 'group_stage'
                    | 'knockout_stage'
                    | 'completed',
                )
              }
              className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink disabled:opacity-60"
            >
              <option value="setup">Setup</option>
              <option value="registration">Registration</option>
              <option value="group_stage">Group Stage</option>
              <option value="knockout_stage">Knockout Stage</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Start Date (ISO 8601, optional)
            </label>
            <input
              type="text"
              disabled={!isAdmin}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="2026-09-15T09:00:00Z"
              className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Confirmed Venue (optional)
            </label>
            <input
              type="text"
              disabled={!isAdmin}
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="QUAD AI Auditorium"
              className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink disabled:opacity-60"
            />
          </div>

          {isAdmin && (
            <div className="sm:col-span-2 flex justify-end pt-2">
              <Button type="submit" variant="primary" size="md" disabled={busy}>
                {busy
                  ? 'Saving...'
                  : current
                    ? 'Save Settings'
                    : 'Initialize Tournament'}
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

export function AdminAuditLogsPanel({
  overview,
}: {
  overview: AdminOverviewSnapshot;
}) {
  return (
    <Card padding="lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-gold" aria-hidden="true" />
          <span>Immutable Audit History</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4 overflow-x-auto">
        {overview.auditLogs.length === 0 ? (
          <p className="text-sm text-ink-muted">No audit log events recorded yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-hairline uppercase tracking-wider text-ink-muted">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Entity</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2">Record ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {overview.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-3 font-mono text-ink-muted whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-ink">
                    {log.action}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-muted">{log.entity_type}</td>
                  <td className="py-2.5 pr-3 font-mono text-ink-muted">
                    {log.actor_id ? log.actor_id.slice(0, 8) : 'system'}
                  </td>
                  <td className="py-2.5 font-mono text-ink-muted truncate max-w-[160px]">
                    {log.entity_id}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
