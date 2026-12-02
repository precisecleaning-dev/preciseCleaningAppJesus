import { getFirestore, type DocumentSnapshot } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { isAdminRole, type RoleDoc } from './jobEvents';

export interface Recipient {
    userId: string;
    name: string;
    email: string;
}

interface SystemUserDoc {
    firstName?: string;
    lastName?: string;
    email?: string;
    status?: string;
    roleId?: string;
}

const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/;

const FIRESTORE_IN_LIMIT = 30;

/** A system_users document as an email recipient. Inactive users and invalid emails get none. */
const recipientFromProfile = (snapshot: DocumentSnapshot): Recipient | null => {
    const user = snapshot.data() as SystemUserDoc | undefined;
    if (!user || user.status === 'Inactive') return null;
    const email = String(user.email ?? '')
        .trim()
        .toLowerCase();
    if (!EMAIL_PATTERN.test(email)) return null;
    const name = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
    return { userId: snapshot.id, name: name || email, email };
};

/** The person's profile in system_users (the ids in tasks are its document ids). */
export const recipientOf = async (userId: string): Promise<Recipient | null> => {
    if (!userId || userId.includes('/')) return null;
    return recipientFromProfile(await getFirestore().collection('system_users').doc(userId).get());
};

/** Every active user whose role is "Admin", once per email address. */
export const adminRecipients = async (): Promise<Recipient[]> => {
    const db = getFirestore();
    const roles = await db.collection('settings_roles').get();
    const adminRoleIds = roles.docs.filter((roleDoc) => isAdminRole(roleDoc.data() as RoleDoc)).map((roleDoc) => roleDoc.id);
    if (adminRoleIds.length === 0) {
        logger.warn('No role named "Admin" in settings_roles: nobody to notify.');
        return [];
    }
    const chunks: string[][] = [];
    for (let start = 0; start < adminRoleIds.length; start += FIRESTORE_IN_LIMIT) chunks.push(adminRoleIds.slice(start, start + FIRESTORE_IN_LIMIT));
    const snapshots = await Promise.all(chunks.map((roleIds) => db.collection('system_users').where('roleId', 'in', roleIds).get()));
    const recipientsByEmail = new Map<string, Recipient>();
    snapshots
        .flatMap((snapshot) => snapshot.docs)
        .map(recipientFromProfile)
        .forEach((recipient) => {
            if (recipient && !recipientsByEmail.has(recipient.email)) recipientsByEmail.set(recipient.email, recipient);
        });
    if (recipientsByEmail.size === 0) logger.warn('The "Admin" role has no active users with a valid email.');
    return [...recipientsByEmail.values()];
};
