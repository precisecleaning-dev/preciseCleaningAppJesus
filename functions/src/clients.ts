import { getFirestore } from 'firebase-admin/firestore';

interface CustomerDoc {
    name?: string;
}

const isDocumentId = (key: string) => !!key && !key.includes('/') && key !== '.' && key !== '..' && !/^__.*__$/.test(key);

/**
 * A job's `client` can be the customer's document id, its legacy (AppSheet) id or already its name, the same
 * three cases the app's customersService handles. Unknown keys are shown as they are.
 */
export const clientNameOf = async (clientKey: string | undefined): Promise<string> => {
    const key = clientKey?.trim() ?? '';
    if (!key) return 'Unknown client';
    const customers = getFirestore().collection('customers');
    if (isDocumentId(key)) {
        const byDocumentId = await customers.doc(key).get();
        const name = (byDocumentId.data() as CustomerDoc | undefined)?.name;
        if (name) return name;
    }
    const byLegacyId = await customers.where('id', '==', key).limit(1).get();
    const legacyName = (byLegacyId.docs[0]?.data() as CustomerDoc | undefined)?.name;
    return legacyName || key;
};
