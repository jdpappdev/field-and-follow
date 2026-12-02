import { useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Archive, Download, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { backupService } from '../../services/dataService';
import type { BackupData } from '../../types';
import { dateKey } from '../../utils/dates';
import { ConfirmDialog } from '../common/ConfirmDialog';

const backupButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-outline bg-surface px-3 text-sm font-semibold text-primary hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50';
const listFormat = new Intl.ListFormat('en', { type: 'conjunction' });
const BackupFiles = registerPlugin<{
  save(options: { name: string; data: string }): Promise<{ saved: boolean }>;
}>('BackupFiles');

function describeBackup(data: BackupData) {
  return listFormat.format([
    `${data.people.length} ${data.people.length === 1 ? 'contact' : 'contacts'}`,
    `${data.visits.length} ${data.visits.length === 1 ? 'visit' : 'visits'}`,
    `${data.standaloneHours.length} standalone hours ${data.standaloneHours.length === 1 ? 'entry' : 'entries'}`,
    `${data.territories.length} ${data.territories.length === 1 ? 'territory' : 'territories'}`,
    `${data.photos.length} ${data.photos.length === 1 ? 'photo' : 'photos'}`,
  ]);
}

export function BackupCard() {
  const { refreshData, setSelectedPersonId } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<BackupData | null>(null);
  const [busy, setBusy] = useState('');
  const [status, setStatus] = useState<{ text: string; error?: true } | null>(null);

  async function run(message: string, action: () => Promise<string>) {
    setBusy(message);
    setStatus(null);
    try {
      const text = await action();
      if (text) setStatus({ text });
    } catch (error) {
      setStatus({ text: error instanceof Error ? error.message : 'The backup operation could not be completed.', error: true });
    } finally {
      setBusy('');
    }
  }

  function download() {
    void run('Preparing backup…', async () => {
      const data = await backupService.exportData();
      const json = JSON.stringify(data);
      const filename = `field-and-follow-${data.mode}-backup-${dateKey()}.json`;
      if (Capacitor.isNativePlatform()) {
        const result = await BackupFiles.save({ name: filename, data: json });
        return result.saved ? 'Backup saved.' : '';
      }
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      return 'Backup download started.';
    });
  }

  function readFile(file: File) {
    void run('Checking backup…', async () => {
      const text = await file.text();
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Choose a valid Field and Follow backup file (.json).');
      }
      setPending(backupService.prepareData(data));
      return '';
    });
  }

  function restore(data: BackupData) {
    setPending(null);
    void run('Restoring records…', async () => {
      await backupService.importData(data);
      setSelectedPersonId(null);
      await refreshData();
      return 'Backup restored.';
    });
  }

  return (
    <section className="glass-card glass-card--frosted max-w-lg rounded-[24px] p-5" aria-labelledby="backup-title">
      <h2 id="backup-title" className="flex items-center gap-3 text-base font-bold text-ink">
        <Archive className="size-5 shrink-0 text-primary" aria-hidden="true" />
        Backup and restore
      </h2>
      <p className="mt-2 text-sm text-muted">Download a copy of your contacts, visits, standalone hours, territories, and photos. Keep the file private so you can restore it later or move it to another device.</p>
      <div className="mt-4 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
        <button type="button" className={backupButton} disabled={Boolean(busy)} onClick={download}>
          <Download className="size-4" aria-hidden="true" /> Download backup
        </button>
        <button type="button" className={backupButton} disabled={Boolean(busy)} onClick={() => input.current?.click()}>
          <Upload className="size-4" aria-hidden="true" /> Restore backup
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          aria-label="Choose backup file"
          hidden
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) readFile(file);
          }}
        />
      </div>
      {busy && <p role="status" className="mt-3 text-sm text-muted">{busy}</p>}
      {status && (
        <p role={status.error ? 'alert' : 'status'} className={`mt-3 text-sm ${status.error ? 'text-red-700' : 'text-primary'}`}>{status.text}</p>
      )}
      {pending && (
        <ConfirmDialog
          isOpen
          title="Replace data with this backup?"
          message={`The backup contains ${describeBackup(pending)}. Restoring will replace the records on this device, including standalone hours. To keep a copy of your current records, cancel and download a backup first.`}
          confirmLabel="Replace and restore"
          isDestructive
          onConfirm={() => restore(pending)}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  );
}
