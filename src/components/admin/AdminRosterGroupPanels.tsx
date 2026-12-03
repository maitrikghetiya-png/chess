import { useState, type FormEvent } from 'react';
import { Grid2X2, ShieldAlert, Trash2, UserPlus, Users } from 'lucide-react';
import type { GroupCode } from '../../types/player';
import type { AdminOverviewSnapshot } from '../../services/tournamentApi';
import {
  assignPlayerGroupApi,
  removePlayerApi,
  upsertPlayerApi,
} from '../../services/tournamentApi';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../ui';

interface PanelCommonProps {
  overview: AdminOverviewSnapshot;
  accessToken: string;
  isAdmin: boolean;
  onSuccess: (message: string) => Promise<void>;
  onError: (message: string) => void;
}

export function AdminPlayersPanel({
  overview,
  accessToken,
  isAdmin,
  onSuccess,
  onError,
}: PanelCommonProps) {
  const tournamentId = overview.tournament?.id ?? '';
  const [slotNumber, setSlotNumber] = useState(1);
  const [studentId, setStudentId] = useState('');
  const [fullName, setFullName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [groupCode, setGroupCode] = useState<GroupCode>('A');
  const [seedNumber, setSeedNumber] = useState(1);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!tournamentId) {
      onError('Initialize tournament settings first before adding players.');
      return;
    }
    setBusy(true);
    try {
      await upsertPlayerApi(
        {
          tournamentId,
          slotNumber,
          studentId,
          fullName,
          photoUrl: photoUrl.trim() || null,
          groupCode,
          seedNumber,
        },
        accessToken,
      );
      setStudentId('');
      setFullName('');
      setPhotoUrl('');
      await onSuccess(`Saved player in Slot #${slotNumber} (Group ${groupCode} Seed ${seedNumber}).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save player.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (playerId: string, name: string) => {
    if (!tournamentId) return;
    setBusy(true);
    try {
      await removePlayerApi(tournamentId, playerId, accessToken);
      await onSuccess(`Removed ${name} from tournament roster.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to remove player.');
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
            <span>Read-only view: Only full Administrators can modify player slots.</span>
          </div>
        </Card>
      )}

      {isAdmin && (
        <Card padding="lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>Register / Update Player Slot (1–16)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Slot Number (1–16)
                </label>
                <input
                  type="number"
                  min={1}
                  max={16}
                  required
                  value={slotNumber}
                  onChange={(e) => setSlotNumber(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Student ID
                </label>
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="QAI-2026-001"
                  className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Competitor Full Name"
                  className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Group
                </label>
                <select
                  value={groupCode}
                  onChange={(e) => setGroupCode(e.target.value as GroupCode)}
                  className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                >
                  <option value="A">Group A</option>
                  <option value="B">Group B</option>
                  <option value="C">Group C</option>
                  <option value="D">Group D</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Group Seed (1–4)
                </label>
                <input
                  type="number"
                  min={1}
                  max={4}
                  required
                  value={seedNumber}
                  onChange={(e) => setSeedNumber(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Photo URL (Optional, https:// or /)
                </label>
                <input
                  type="text"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="/src/assets/images/..."
                  className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-1">
                <Button type="submit" variant="primary" size="md" disabled={busy || !tournamentId}>
                  {busy ? 'Saving...' : 'Save Player Slot'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>16-Slot Championship Roster</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border-hairline text-xs uppercase tracking-wider text-ink-muted">
                <th className="py-2 pr-3">Slot</th>
                <th className="py-2 pr-3">Competitor</th>
                <th className="py-2 pr-3">Student ID</th>
                <th className="py-2 pr-3">Group / Seed</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {overview.slots.map((slot) => (
                <tr key={slot.slotNumber}>
                  <td className="py-2.5 pr-3 font-mono text-xs text-ink-muted">
                    #{String(slot.slotNumber).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-ink">
                    {slot.isRegistered ? slot.name : 'Open Slot'}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-xs text-ink-muted">
                    {slot.isRegistered ? slot.studentId : '—'}
                  </td>
                  <td className="py-2.5 pr-3 text-xs">
                    <Badge variant={slot.isRegistered ? 'navy' : 'neutral'}>
                      Grp {slot.groupCode} · Seed {slot.seedNumber}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right">
                    {isAdmin && slot.isRegistered && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => handleRemove(slot.id, slot.name)}
                      >
                        Remove
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminGroupsPanel({
  overview,
  accessToken,
  isAdmin,
  onSuccess,
  onError,
}: PanelCommonProps) {
  const tournamentId = overview.tournament?.id ?? '';
  const registeredPlayers = overview.slots.filter((s) => s.isRegistered);
  const [selectedPlayerId, setSelectedPlayerId] = useState(registeredPlayers[0]?.id ?? '');
  const [groupCode, setGroupCode] = useState<GroupCode>('A');
  const [seedNumber, setSeedNumber] = useState(1);
  const [busy, setBusy] = useState(false);

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    if (!tournamentId || !selectedPlayerId) {
      onError('Select a registered player and initialize the tournament first.');
      return;
    }
    setBusy(true);
    try {
      await assignPlayerGroupApi(
        {
          tournamentId,
          playerId: selectedPlayerId,
          groupCode,
          seedNumber,
        },
        accessToken,
      );
      await onSuccess(`Assigned player to Group ${groupCode} Seed #${seedNumber}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to assign player.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {isAdmin && (
        <Card padding="lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Grid2X2 className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>Assign Group &amp; Seed</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleAssign} className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Registered Player
                </label>
                <select
                  value={selectedPlayerId}
                  onChange={(e) => setSelectedPlayerId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                >
                  {registeredPlayers.length === 0 && (
                    <option value="">No registered players yet</option>
                  )}
                  {registeredPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.studentId}) — Currently Grp {p.groupCode} #{p.seedNumber}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Target Group
                </label>
                <select
                  value={groupCode}
                  onChange={(e) => setGroupCode(e.target.value as GroupCode)}
                  className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                >
                  <option value="A">Group A</option>
                  <option value="B">Group B</option>
                  <option value="C">Group C</option>
                  <option value="D">Group D</option>
                </select>
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-ink-muted mb-1">
                    Seed (1–4)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={seedNumber}
                    onChange={(e) => setSeedNumber(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={busy || registeredPlayers.length === 0}
                >
                  Assign
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(['A', 'B', 'C', 'D'] as const).map((code) => {
          const groupSlots = overview.slots
            .filter((s) => s.groupCode === code)
            .sort((a, b) => a.seedNumber - b.seedNumber);

          return (
            <Card key={code} padding="md">
              <CardHeader>
                <CardTitle>Group {code}</CardTitle>
              </CardHeader>
              <CardContent className="pt-3 space-y-2">
                {groupSlots.map((slot) => (
                  <div
                    key={slot.slotNumber}
                    className="flex items-center justify-between rounded-lg bg-surface-muted/60 px-3 py-2 text-xs"
                  >
                    <span className="font-mono font-semibold text-ink-muted">
                      Seed #{slot.seedNumber}
                    </span>
                    <span className="font-semibold text-ink">
                      {slot.isRegistered ? slot.name : 'Unregistered Slot'}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
