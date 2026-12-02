import type { PhotoKind } from '../types';

// Storage paths shared with the web (same sanitizing and file naming as web-jesus/src/services/storageService.ts).

const MAX_SEGMENT_LENGTH = 80;
const FALLBACK_EXTENSION = 'bin';

/** "Café Ñandú #2" → "Cafe_Nandu_2": no accents or symbols, spaces as "_", at most 80 characters. */
export const sanitizeForPath = (text: string): string =>
    (text || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9\s_-]/g, '')
        .trim()
        .replace(/\s+/g, '_')
        .substring(0, MAX_SEGMENT_LENGTH) || 'unknown';

let uploadSequence = 0;

/** "{prefix}_{timestamp}_{sequence}0_{random}.{extension}": unique even for several files in the same millisecond. */
export const uniqueFileName = (prefix: string, extension: string): string => {
    uploadSequence += 1;
    const sequence = String(uploadSequence % 100000).padStart(5, '0');
    const random = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now()}_${sequence}0_${random}.${extension}`;
};

/** The file's extension in lowercase. A compressed photo is always "jpg", whatever its original name says. */
export const fileExtensionOf = (fileName: string, mimeType: string): string => {
    if (mimeType === 'image/jpeg') return 'jpg';
    const match = fileName.match(/\.([a-zA-Z0-9]{1,8})$/);
    return match ? match[1].toLowerCase() : FALLBACK_EXTENSION;
};

/** Contract with the web: {Client}/BeforePhotos|AfterPhotos/{address}_{unique}.jpg */
export const photoStoragePath = (clientName: string, address: string, kind: PhotoKind): string => {
    const folder = kind === 'before' ? 'BeforePhotos' : 'AfterPhotos';
    return `${sanitizeForPath(clientName)}/${folder}/${uniqueFileName(sanitizeForPath(address), 'jpg')}`;
};

/** Contract with the web: {Client}/NoteFiles/{address}_{unique}.{ext} (files attached to a house note). */
export const noteFileStoragePath = (clientName: string, address: string, fileName: string, mimeType: string): string =>
    `${sanitizeForPath(clientName)}/NoteFiles/${uniqueFileName(sanitizeForPath(address), fileExtensionOf(fileName, mimeType))}`;
