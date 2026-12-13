import { httpsCallable } from 'firebase/functions';
import { functions } from '../config/firebase';
import { t } from '../constants/strings';
import { asText, isRecord } from '../utils/firestoreValues';

/**
 * Deletes the signed-in user's own account (required by App Store and Google Play).
 *
 * The work is done by the Cloud Function `deletemyaccount`, which lives in the WEB app's repo
 * (functions/src/deleteAccount.ts) and is shared by both apps: it removes the sign-in and the
 * contact details, sets the user Inactive and keeps the work and payroll history. It only ever
 * deletes the account of the caller. After it succeeds the caller must sign out locally.
 */
export const deleteMyAccount = async (): Promise<void> => {
    await httpsCallable(functions, 'deletemyaccount')();
};

/** Message for the person when the function refuses or fails (for example, the only Administrator). */
export const deleteAccountErrorMessage = (error: unknown): string => {
    const code = isRecord(error) ? asText(error.code) : '';
    const message = isRecord(error) ? asText(error.message) : '';
    if (code === 'functions/failed-precondition' && message) return message;
    if (code === 'functions/unauthenticated') return t.deleteAccountSessionExpired;
    return t.deleteAccountError;
};

/** True when the typed email is the email of the account (ignores case and surrounding spaces). */
export const isAccountEmailConfirmed = (typedEmail: string, accountEmail: string): boolean => {
    const normalizedAccountEmail = accountEmail.trim().toLowerCase();
    return normalizedAccountEmail !== '' && typedEmail.trim().toLowerCase() === normalizedAccountEmail;
};
