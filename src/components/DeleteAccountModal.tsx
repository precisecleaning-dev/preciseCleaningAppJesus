import { Mail, UserX, X } from 'lucide-react-native';
import { Modal, ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { fmt, t } from '../constants/strings';
import { useDeleteAccount } from '../hooks/useDeleteAccount';
import { accents, colors } from '../theme/tokens';
import { styles } from './DeleteAccountModal.styles';
import AppText from './ui/AppText';
import Button from './ui/Button';
import TextField from './ui/TextField';
import Touchable from './ui/Touchable';

interface Props {
    isVisible: boolean;
    onClose: () => void;
}

const CONSEQUENCES = [t.deleteAccountSignedOut, t.deleteAccountContactRemoved, t.deleteAccountHistoryKept];

/** Full-screen confirmation to delete the signed-in account: explains what happens and asks for the account email. */
const DeleteAccountModal = ({ isVisible, onClose }: Props) => {
    const { accountEmail, typedEmail, setTypedEmail, isDeleting, canDelete, deleteAccount } = useDeleteAccount();

    const handleClose = () => {
        if (isDeleting) return;
        setTypedEmail('');
        onClose();
    };

    return (
        <Modal visible={isVisible} onRequestClose={handleClose}>
            <SafeAreaProvider>
                <SafeAreaView style={styles.screen}>
                    <View style={styles.header}>
                        <AppText variant="h2" style={styles.title} numberOfLines={1}>
                            {t.deleteAccount}
                        </AppText>
                        <Touchable onPress={handleClose} style={styles.closeButton} accessibilityLabel={t.close}>
                            <X size={24} color={colors.text} />
                        </Touchable>
                    </View>

                    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                        <AppText variant="title">{t.deleteAccountWarning}</AppText>
                        <View style={styles.consequences}>
                            {CONSEQUENCES.map((consequence) => (
                                <AppText key={consequence} variant="body" tone="muted">
                                    • {consequence}
                                </AppText>
                            ))}
                        </View>

                        <AppText variant="small">{fmt(t.deleteAccountTypeEmail, { email: accountEmail })}</AppText>
                        <TextField
                            icon={Mail}
                            value={typedEmail}
                            onChangeText={setTypedEmail}
                            placeholder={t.email}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                            editable={!isDeleting}
                            accessibilityLabel={t.deleteAccountEmailField}
                        />

                        <View style={styles.actions}>
                            <Button
                                variant="danger"
                                label={t.deleteAccount}
                                onPress={deleteAccount}
                                disabled={!canDelete}
                                loading={isDeleting}
                                icon={<UserX size={18} color={accents.coral.ink} />}
                            />
                            <Button variant="outline" label={t.cancel} onPress={handleClose} disabled={isDeleting} />
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </SafeAreaProvider>
        </Modal>
    );
};

export default DeleteAccountModal;
