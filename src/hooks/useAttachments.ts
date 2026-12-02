import { useState } from 'react';
import { Alert } from 'react-native';
import { fmt, t } from '../constants/strings';
import {
    pickAttachmentFiles,
    uploadPickedFiles,
    type AttachmentSource,
    type PickedAttachmentFile,
    type UploadProgress,
    type UploadSummary,
} from '../services/attachmentFilesService';
import { removeAttachment, uploadAttachment } from '../services/attachmentsService';
import type { AttachmentOwner } from '../utils/attachmentPaths';
import type { TaskAttachment } from '../types/tasks';
import { confirmAction } from '../utils/confirm';
import { errorCode } from '../utils/ids';
import { useGuardedWrite } from './useGuardedWrite';

export const useAttachments = () => {
    const { warnIfOffline } = useGuardedWrite(t.attachmentsOffline);
    const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);

    const pickFiles = (source: AttachmentSource): Promise<PickedAttachmentFile[]> =>
        pickAttachmentFiles(source)
            .then((result) => {
                if ('denied' in result) {
                    Alert.alert(t.error, source === 'camera' ? t.cameraDenied : t.galleryDenied);
                    return [];
                }
                return result.files;
            })
            .catch((error: unknown) => {
                console.error('Picking attachments failed:', error);
                Alert.alert(t.error, fmt(t.attachmentsPickError, { code: errorCode(error) }));
                return [];
            });

    const uploadFiles = (owner: AttachmentOwner, files: PickedAttachmentFile[]): Promise<UploadSummary> => {
        if (files.length === 0) return Promise.resolve({ uploaded: [], failedNames: [] });
        if (warnIfOffline()) return Promise.resolve({ uploaded: [], failedNames: files.map((file) => file.name) });
        setUploadProgress({ fileName: files[0].name, position: 1, total: files.length, progress: 0 });
        return uploadPickedFiles(files, (prepared, onProgress) => uploadAttachment(owner, prepared, onProgress), setUploadProgress).then((summary) => {
            setUploadProgress(null);
            if (summary.failedNames.length > 0) Alert.alert(t.attachmentsUploadFailedTitle, fmt(t.attachmentsUploadFailedBody, { names: summary.failedNames.join('\n') }));
            return summary;
        });
    };

    const confirmAndRemove = (owner: AttachmentOwner, attachment: TaskAttachment): Promise<boolean> => {
        if (warnIfOffline()) return Promise.resolve(false);
        return confirmAction(t.attachmentRemoveConfirmTitle, fmt(t.attachmentRemoveConfirmBody, { name: attachment.name }), t.attachmentRemove, t.cancel, true).then(
            (isConfirmed) => {
                if (!isConfirmed) return false;
                return removeAttachment(owner, attachment)
                    .then(() => true)
                    .catch((error: unknown) => {
                        console.error('Removing attachment failed:', error);
                        Alert.alert(t.error, fmt(t.taskSaveError, { code: errorCode(error) }));
                        return false;
                    });
            },
        );
    };

    return { uploadProgress, isUploading: uploadProgress !== null, pickFiles, uploadFiles, confirmAndRemove };
};
