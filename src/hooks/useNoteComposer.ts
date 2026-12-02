import { useState } from 'react';
import { Alert } from 'react-native';
import { fmt, t } from '../constants/strings';
import { useOutbox } from '../context/OutboxContext';
import { useCurrentUser } from '../context/SessionContext';
import { logActivity } from '../services/activityLog';
import { uploadPickedFiles, type AttachmentSource, type PickedAttachmentFile, type UploadProgress } from '../services/attachmentFilesService';
import { applyEmployeeNote } from '../services/jobsService';
import { deleteNoteFiles, uploadNoteFile } from '../services/noteFilesService';
import { discardPickerCopy } from '../services/photoService';
import type { FileAttachment, NoteHistoryEntry } from '../types';
import { errorCode } from '../utils/ids';
import { useAttachments } from './useAttachments';
import { useGuardedWrite } from './useGuardedWrite';

export const MAX_NOTE_FILES = 10;

/** The house the Employee's Note belongs to. */
export interface NoteComposerTarget {
    propertyId: string;
    clientName: string;
    address: string;
    /** "Client — Address", for the activity log and error messages. */
    label: string;
}

/**
 * The Employee's Note composer: text plus images and files picked but not uploaded yet.
 * - Text only → the offline outbox, as always.
 * - With files → needs signal; all files are uploaded and the note is written, or nothing is kept
 *   (uploaded files are deleted again and the draft stays to retry).
 */
export const useNoteComposer = ({ propertyId, clientName, address, label }: NoteComposerTarget) => {
    const user = useCurrentUser();
    const { addNote } = useOutbox();
    const { pickFiles } = useAttachments();
    const { warnIfOffline } = useGuardedWrite(t.noteFilesOffline);
    const [draftFiles, setDraftFiles] = useState<PickedAttachmentFile[]>([]);
    const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
    const isUploading = uploadProgress !== null;

    const addToDraft = (pickedFiles: PickedAttachmentFile[]) => {
        if (pickedFiles.length === 0) return;
        const room = MAX_NOTE_FILES - draftFiles.length;
        const acceptedFiles = pickedFiles.slice(0, Math.max(room, 0));
        pickedFiles.slice(acceptedFiles.length).forEach((file) => discardPickerCopy(file.localUri));
        if (acceptedFiles.length < pickedFiles.length) Alert.alert(t.error, fmt(t.noteFilesLimit, { n: MAX_NOTE_FILES }));
        setDraftFiles((current) => [...current, ...acceptedFiles]);
    };

    const pickInto = (source: AttachmentSource) => {
        pickFiles(source).then(addToDraft);
    };

    const addImages = () =>
        Alert.alert(t.noteImageSourceTitle, undefined, [
            { text: t.noteTakePhoto, onPress: () => pickInto('camera') },
            { text: t.noteChooseFromLibrary, onPress: () => pickInto('library') },
            { text: t.cancel, style: 'cancel' },
        ]);

    const addFiles = () => pickInto('document');

    const removeDraftFile = (pickId: string) => {
        draftFiles.filter((file) => file.pickId === pickId).forEach((file) => discardPickerCopy(file.localUri));
        setDraftFiles((current) => current.filter((file) => file.pickId !== pickId));
    };

    const clearDraft = (sentFiles: PickedAttachmentFile[]) => {
        sentFiles.forEach((file) => discardPickerCopy(file.localUri));
        setDraftFiles([]);
    };

    const saveNoteWithFiles = (text: string, attachments: FileAttachment[]): Promise<boolean> => {
        const entry: NoteHistoryEntry = { field: 'employeeNote', text, user: user.email, at: new Date().toISOString(), action: 'created', attachments };
        return applyEmployeeNote(propertyId, entry)
            .then((change) => {
                if (change) logActivity({ action: 'update', user, targetId: propertyId, targetLabel: label, changes: [{ field: 'employeeNote', ...change }] });
                return true;
            })
            .catch((error: unknown) => {
                console.error('Saving the note with files failed:', error);
                deleteNoteFiles(attachments);
                Alert.alert(t.error, fmt(t.noteSaveFailed, { code: errorCode(error) }));
                return false;
            });
    };

    const sendWithFiles = (text: string): Promise<boolean> => {
        if (warnIfOffline()) return Promise.resolve(false);
        const files = draftFiles;
        setUploadProgress({ fileName: files[0].name, position: 1, total: files.length, progress: 0 });
        return uploadPickedFiles(files, (prepared, onProgress) => uploadNoteFile({ clientName, address }, prepared, onProgress), setUploadProgress)
            .then(({ uploaded, failedNames }) => {
                if (failedNames.length > 0) {
                    deleteNoteFiles(uploaded);
                    Alert.alert(t.noteFilesFailedTitle, fmt(t.noteFilesFailedBody, { names: failedNames.join('\n') }));
                    return false;
                }
                return saveNoteWithFiles(text, uploaded);
            })
            .catch((error: unknown) => {
                console.error('Sending the note with files failed:', error);
                Alert.alert(t.error, fmt(t.noteSaveFailed, { code: errorCode(error) }));
                return false;
            })
            .then((isSent) => {
                setUploadProgress(null);
                if (isSent) clearDraft(files);
                return isSent;
            });
    };

    /** Resolves true when the draft can be cleared (sent, or queued for when there is signal). */
    const sendNote = (text: string): Promise<boolean> => {
        if (isUploading) return Promise.resolve(false);
        if (draftFiles.length === 0) {
            addNote(propertyId, text, label);
            return Promise.resolve(true);
        }
        return sendWithFiles(text);
    };

    return { draftFiles, uploadProgress, isUploading, addImages, addFiles, removeDraftFile, sendNote };
};
