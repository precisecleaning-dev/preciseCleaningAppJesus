import { useState } from 'react';
import { t } from '../constants/strings';
import { useSession } from '../context/SessionContext';
import { deleteAccountErrorMessage, deleteMyAccount, isAccountEmailConfirmed } from '../services/accountService';
import { useGuardedWrite } from './useGuardedWrite';

/**
 * State and action of the "Delete my account" confirmation: the person types the email of the
 * account, and only then the account can be deleted. Needs a connection (it is a Cloud Function).
 * On success the session is closed, so the app goes back to the sign-in screen.
 */
export const useDeleteAccount = () => {
    const { authUser, user, signOut } = useSession();
    const { runWrite } = useGuardedWrite(t.deleteAccountOffline);
    const [typedEmail, setTypedEmail] = useState('');
    const [isDeleting, setDeleting] = useState(false);
    const accountEmail = authUser?.email ?? user?.email ?? '';
    const canDelete = isAccountEmailConfirmed(typedEmail, accountEmail) && !isDeleting;

    const deleteAccount = () => {
        if (!canDelete) return;
        setDeleting(true);
        runWrite(async () => {
            await deleteMyAccount();
            return true;
        }, deleteAccountErrorMessage).then((wasDeleted) => {
            setDeleting(false);
            if (wasDeleted) signOut();
        });
    };

    return { accountEmail, typedEmail, setTypedEmail, isDeleting, canDelete, deleteAccount };
};
