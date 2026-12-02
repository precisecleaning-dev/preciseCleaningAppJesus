import type { FileAttachment } from '../types';
import { noteFileStoragePath } from '../utils/storagePaths';
import type { PreparedAttachmentFile } from './attachmentsService';
import { deleteFromStorage, uploadToStorage } from './storageService';

/** The house a note belongs to: its client and address name the Storage folder and file. */
export interface NoteFilesTarget {
    clientName: string;
    address: string;
}

/**
 * Uploads one file of a house note to Storage ({Client}/NoteFiles/…) and returns its attachment.
 * It does not touch Firestore: the note entry that links the files is written afterwards, all at once.
 */
export const uploadNoteFile = async ({ clientName, address }: NoteFilesTarget, file: PreparedAttachmentFile, onProgress?: (progress: number) => void): Promise<FileAttachment> => {
    const path = noteFileStoragePath(clientName, address, file.name, file.type);
    const url = await uploadToStorage(file.localUri, path, { contentType: file.type, onProgress });
    return { name: file.name, url, path, type: file.type, size: file.size };
};

/** Deletes files of a note that was never saved. Best effort: a file that can't be deleted is only logged. */
export const deleteNoteFiles = async (attachments: FileAttachment[]): Promise<void> => {
    const results = await Promise.allSettled(attachments.map((attachment) => deleteFromStorage(attachment.path)));
    results.forEach((result) => {
        if (result.status === 'rejected') console.error('Note file could not be deleted:', result.reason);
    });
};
