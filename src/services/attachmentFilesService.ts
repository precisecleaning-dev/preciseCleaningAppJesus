import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import type { FileAttachment, PhotoConfig } from '../types';
import { MAX_ATTACHMENT_BYTES } from '../utils/fileSize';
import { makeId } from '../utils/ids';
import type { PreparedAttachmentFile } from './attachmentsService';
import { compressPhoto, discard } from './photoService';

export type AttachmentSource = 'camera' | 'library' | 'document';

export interface PickedAttachmentFile {
    pickId: string;
    localUri: string;
    name: string;
    mimeType: string;
    size: number;
}

export type AttachmentPickResult = { files: PickedAttachmentFile[] } | { denied: true };

export interface ReadyAttachmentFile extends PreparedAttachmentFile {
    isTemporaryCopy: boolean;
}

const UNKNOWN_MIME_TYPE = 'application/octet-stream';
const MAX_SELECTION = 10;

const ATTACHMENT_IMAGE_SETTINGS: PhotoConfig = {
    allowTakePhoto: true,
    allowUploadFromDevice: true,
    compressionQuality: 0.85,
    maxImageWidth: 1920,
    maxSizeMB: 1,
};

export const isImageType = (mimeType: string): boolean => mimeType.startsWith('image/');

const fallbackPhotoName = (index: number) => `photo-${Date.now()}-${index + 1}.jpg`;

const fromImagePicker = (result: ImagePicker.ImagePickerResult): PickedAttachmentFile[] =>
    result.canceled
        ? []
        : result.assets.map((asset, index) => ({
              pickId: makeId('file'),
              localUri: asset.uri,
              name: asset.fileName || fallbackPhotoName(index),
              mimeType: asset.mimeType || 'image/jpeg',
              size: asset.fileSize ?? 0,
          }));

const fromDocumentPicker = (result: DocumentPicker.DocumentPickerResult): PickedAttachmentFile[] =>
    result.canceled
        ? []
        : result.assets.map((asset) => ({
              pickId: makeId('file'),
              localUri: asset.uri,
              name: asset.name,
              mimeType: asset.mimeType || UNKNOWN_MIME_TYPE,
              size: asset.size ?? 0,
          }));

export const pickAttachmentFiles = async (source: AttachmentSource): Promise<AttachmentPickResult> => {
    if (source === 'document') return { files: fromDocumentPicker(await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true })) };
    if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) return { denied: true };
        return { files: fromImagePicker(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })) };
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return { denied: true };
    return {
        files: fromImagePicker(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: MAX_SELECTION, quality: 1 })),
    };
};

const sizeOf = (localUri: string, fallbackSize: number): number => {
    const size = new File(localUri).size;
    return size > 0 ? size : fallbackSize;
};

export const prepareAttachmentFile = async (picked: PickedAttachmentFile): Promise<ReadyAttachmentFile> => {
    const original: ReadyAttachmentFile = {
        localUri: picked.localUri,
        name: picked.name,
        type: picked.mimeType,
        size: sizeOf(picked.localUri, picked.size),
        isTemporaryCopy: false,
    };
    if (!isImageType(picked.mimeType)) return original;
    return compressPhoto(picked.localUri, ATTACHMENT_IMAGE_SETTINGS)
        .then((compressedUri): ReadyAttachmentFile => ({ localUri: compressedUri, name: picked.name, type: 'image/jpeg', size: sizeOf(compressedUri, 0), isTemporaryCopy: true }))
        .catch((error: unknown) => {
            console.error('Image compression failed, uploading the original:', error);
            return original;
        });
};

export const discardPreparedFile = (file: ReadyAttachmentFile) => {
    if (file.isTemporaryCopy) discard(new File(file.localUri));
};

export interface UploadProgress {
    fileName: string;
    position: number;
    total: number;
    progress: number;
}

export interface UploadSummary {
    uploaded: FileAttachment[];
    failedNames: string[];
}

/** Stores one prepared file somewhere (a task, a house note…) and returns its attachment. */
export type UploadPreparedFile = (file: PreparedAttachmentFile, onProgress: (progress: number) => void) => Promise<FileAttachment>;

/** Prepares (compresses images), checks the 25 MB limit and uploads one file. Null when it was skipped or failed. */
const uploadOneFile = (picked: PickedAttachmentFile, upload: UploadPreparedFile, onProgress: (progress: number) => void): Promise<FileAttachment | null> =>
    prepareAttachmentFile(picked).then((prepared) => {
        if (prepared.size > MAX_ATTACHMENT_BYTES) {
            discardPreparedFile(prepared);
            return null;
        }
        return upload(prepared, onProgress)
            .then((attachment) => {
                discardPreparedFile(prepared);
                return attachment;
            })
            .catch((error: unknown) => {
                discardPreparedFile(prepared);
                console.error('Attachment upload failed:', error);
                return null;
            });
    });

/** Uploads the files one after another, reporting the progress of each. A file that fails doesn't stop the others. */
export const uploadPickedFiles = (files: PickedAttachmentFile[], upload: UploadPreparedFile, onFileProgress: (progress: UploadProgress) => void): Promise<UploadSummary> =>
    files.reduce<Promise<UploadSummary>>(
        (previous, file, index) =>
            previous.then((summary) =>
                uploadOneFile(file, upload, (progress) => onFileProgress({ fileName: file.name, position: index + 1, total: files.length, progress })).then((attachment) =>
                    attachment ? { ...summary, uploaded: [...summary.uploaded, attachment] } : { ...summary, failedNames: [...summary.failedNames, file.name] },
                ),
            ),
        Promise.resolve({ uploaded: [], failedNames: [] }),
    );
