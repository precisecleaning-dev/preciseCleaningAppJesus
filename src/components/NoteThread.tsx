import { t } from '../constants/strings';
import type { NoteHistoryEntry } from '../types';
import { asTaskAttachments } from '../utils/taskValues';
import MessageThread, { type ComposerAttachments, type ThreadMessage } from './MessageThread';

interface Props {
    title: string;
    field: NoteHistoryEntry['field'];
    legacyText: string;
    history: NoteHistoryEntry[];
    pending?: NoteHistoryEntry[];
    myEmail: string;
    canWrite: boolean;
    /** Resolves true when the draft can be cleared. */
    onSend?: (text: string) => Promise<boolean>;
    composerAttachments?: ComposerAttachments;
}

const textOf = (entry: NoteHistoryEntry) => String(entry.text || '').trim();

const NoteThread = ({ title, field, legacyText, history, pending = [], myEmail, canWrite, onSend, composerAttachments }: Props) => {
    // notesHistory is written by the web, the app and the console: attachments that can't be shown are dropped.
    const entries = history
        .filter((entry) => entry.field === field)
        .map((entry) => ({ entry, attachments: asTaskAttachments(entry.attachments) }))
        .filter(({ entry, attachments }) => textOf(entry) !== '' || attachments.length > 0);
    const myNormalizedEmail = myEmail.toLowerCase();
    const savedMessages: ThreadMessage[] =
        entries.length > 0
            ? entries.map(({ entry, attachments }, index) => {
                  const authorEmail = String(entry.user || '');
                  return {
                      key: `${entry.at}-${index}`,
                      text: textOf(entry),
                      isMine: authorEmail.toLowerCase() === myNormalizedEmail,
                      author: authorEmail.split('@')[0],
                      at: entry.at,
                      attachments,
                  };
              })
            : legacyText.trim()
              ? [{ key: 'legacy', text: legacyText.trim(), isMine: false, author: '', at: '' }]
              : [];
    const savedKeys = new Set(entries.map(({ entry }) => `${entry.at}|${entry.text}`));
    const pendingMessages: ThreadMessage[] = pending
        .filter((entry) => entry.field === field && !savedKeys.has(`${entry.at}|${entry.text}`))
        .map((entry) => ({ key: `p-${entry.at}`, text: entry.text, isMine: true, author: '', at: entry.at, isPending: true }));

    return (
        <MessageThread
            title={title}
            messages={[...savedMessages, ...pendingMessages]}
            emptyText="—"
            placeholder={t.writeNote}
            canWrite={canWrite}
            onSend={onSend}
            composerAttachments={composerAttachments}
        />
    );
};

export default NoteThread;
