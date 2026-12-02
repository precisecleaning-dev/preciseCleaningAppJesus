import type { CameraView } from 'expo-camera';
import { useRef, useState } from 'react';
import { discardPickerCopy } from '../services/photoService';

/** Photos per batch, the same limit as picking from the gallery. */
export const MAX_CAPTURED_PHOTOS = 30;

/**
 * The photos taken in one camera session. They stay as temporary files (app cache) until Done hands them to
 * the photo queue, which compresses them and deletes the originals; discarding deletes them right away.
 */
export const usePhotoCapture = () => {
    const [photoUris, setPhotoUris] = useState<string[]>([]);
    const [isSaving, setSaving] = useState(false);
    // A ref, not state: two taps in the same frame must not start two captures.
    const isCapturing = useRef(false);
    const hasReachedLimit = photoUris.length >= MAX_CAPTURED_PHOTOS;

    /** Takes one photo; returns false if it failed (the camera keeps working). */
    const takePhoto = async (camera: CameraView | null): Promise<boolean> => {
        if (!camera || isCapturing.current || hasReachedLimit) return true;
        isCapturing.current = true;
        setSaving(true);
        let isTaken = true;
        try {
            const picture = await camera.takePictureAsync({ quality: 1 });
            setPhotoUris((current) => [...current, picture.uri]);
        } catch (error) {
            console.error('Error taking photo:', error);
            isTaken = false;
        }
        isCapturing.current = false;
        setSaving(false);
        return isTaken;
    };

    const removePhoto = (photoUri: string) => {
        discardPickerCopy(photoUri);
        setPhotoUris((current) => current.filter((uri) => uri !== photoUri));
    };

    const discardAll = () => photoUris.forEach(discardPickerCopy);

    return { photoUris, isSaving, hasReachedLimit, takePhoto, removePhoto, discardAll };
};
