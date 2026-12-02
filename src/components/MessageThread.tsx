import { LinearGradient } from 'expo-linear-gradient';
import { ImagePlus, Paperclip, Send } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { t } from '../constants/strings';
import type { UploadProgress } from '../services/attachmentFilesService';
import { colors, gradients } from '../theme/tokens';
import type { FileAttachment } from '../types';
import { formatDateTime } from '../utils/dateFormat';
import AttachmentList, { type AttachmentListItem } from './AttachmentList';
import { styles } from './MessageThread.styles';
import UploadProgressRow from './UploadProgressRow';
import AppText from './ui/AppText';
import TextField from './ui/TextField';
import Touchable from './ui/Touchable';

export interface ThreadMessage {
    key: string;
    text: string;
    author: string;
    at: string;
    isMine: boolean;
    isPending?: boolean;
    attachments?: FileAttachment[];
}

/** Images and files the writer adds to the message before sending it (optional: task comments don't use it). */
export interface ComposerAttachments {
    /** Picked and not uploaded yet, each with its remove action. */
    items: AttachmentListItem[];
    uploadProgress: UploadProgress | null;
    onAddImages: () => void;
    onAddFiles: () => void;
}

interface Props {
    title: string;
    messages: ThreadMessage[];
    emptyText: string;
    placeholder: string;
    canWrite: boolean;
    onSend?: (text: string) => Promise<boolean>;
    onDraftChange?: (text: string) => void;
    pendingLabel?: string;
    maxLength?: number;
    composerAttachments?: ComposerAttachments;
}

const attachmentItemsOf = (attachments: FileAttachment[]): AttachmentListItem[] =>
    attachments.map((attachment) => ({
        key: attachment.path || attachment.url,
        name: attachment.name,
        type: attachment.type,
        size: attachment.size,
        uri: attachment.url,
        isPending: false,
    }));

const MessageThread = ({ title, messages, emptyText, placeholder, canWrite, onSend, onDraftChange, pendingLabel = t.pendingSync, maxLength, composerAttachments }: Props) => {
    const [draft, setDraft] = useState('');
    const [isSending, setSending] = useState(false);
    const trimmedDraft = draft.trim();
    const hasDraftAttachments = (composerAttachments?.items.length ?? 0) > 0;
    const canSend = (!!trimmedDraft || hasDraftAttachments) && !isSending;

    const updateDraft = (text: string) => {
        setDraft(text);
        onDraftChange?.(text);
    };

    const handleSendPress = () => {
        if (!canSend || !onSend) return;
        setSending(true);
        onSend(trimmedDraft).then((isSent) => {
            setSending(false);
            if (isSent) updateDraft('');
        });
    };

    return (
        <View style={styles.wrap}>
            <AppText variant="title">{title}</AppText>
            {messages.length === 0 && (
                <AppText variant="small" tone="soft">
                    {emptyText}
                </AppText>
            )}
            {messages.map((message) => (
                <View key={message.key} style={[styles.bubble, message.isMine ? styles.mine : styles.theirs, message.isPending && styles.pending]}>
                    {!!message.text && <AppText variant="body">{message.text}</AppText>}
                    {!!message.attachments?.length && <AttachmentList items={attachmentItemsOf(message.attachments)} size="compact" />}
                    {(message.author || message.at || message.isPending) && (
                        <AppText variant="caption" tone="muted">
                            {[message.author, formatDateTime(message.at), message.isPending ? pendingLabel : ''].filter(Boolean).join(' · ')}
                        </AppText>
                    )}
                </View>
            ))}
            {canWrite && onSend && composerAttachments && (
                <>
                    <AttachmentList items={composerAttachments.items} size="compact" />
                    {composerAttachments.uploadProgress && <UploadProgressRow progress={composerAttachments.uploadProgress} />}
                </>
            )}
            {canWrite && onSend && (
                <View style={styles.composer}>
                    {composerAttachments && (
                        <>
                            <Touchable
                                onPress={composerAttachments.onAddImages}
                                disabled={isSending}
                                accessibilityLabel={t.noteAttachImage}
                                style={[styles.attachButton, isSending && styles.sendDisabled]}
                            >
                                <ImagePlus size={20} color={colors.primaryDark} />
                            </Touchable>
                            <Touchable
                                onPress={composerAttachments.onAddFiles}
                                disabled={isSending}
                                accessibilityLabel={t.noteAttachFile}
                                style={[styles.attachButton, isSending && styles.sendDisabled]}
                            >
                                <Paperclip size={20} color={colors.primaryDark} />
                            </Touchable>
                        </>
                    )}
                    <TextField
                        containerStyle={styles.inputContainer}
                        style={styles.input}
                        value={draft}
                        onChangeText={updateDraft}
                        placeholder={placeholder}
                        multiline
                        maxLength={maxLength}
                        editable={!isSending}
                        accessibilityLabel={placeholder}
                    />
                    <Touchable onPress={handleSendPress} disabled={!canSend} accessibilityLabel={t.send} haptic="medium" style={!canSend && styles.sendDisabled}>
                        <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendButton}>
                            {isSending ? <ActivityIndicator color={colors.white} /> : <Send size={20} color={colors.white} />}
                        </LinearGradient>
                    </Touchable>
                </View>
            )}
        </View>
    );
};

export default MessageThread;
