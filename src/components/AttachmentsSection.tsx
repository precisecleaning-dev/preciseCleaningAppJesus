import { Camera, ImagePlus, Paperclip } from 'lucide-react-native';
import { View } from 'react-native';
import { t } from '../constants/strings';
import type { AttachmentSource, PickedAttachmentFile, UploadProgress } from '../services/attachmentFilesService';
import { colors } from '../theme/tokens';
import type { TaskAttachment } from '../types/tasks';
import AttachmentList, { type AttachmentListItem } from './AttachmentList';
import { styles } from './AttachmentsSection.styles';
import UploadProgressRow from './UploadProgressRow';
import AppText from './ui/AppText';
import Button from './ui/Button';

interface Props {
    attachments: TaskAttachment[];
    pendingFiles?: PickedAttachmentFile[];
    pendingNote?: string;
    canUpload: boolean;
    canRemove: boolean;
    uploadProgress?: UploadProgress | null;
    onAdd: (source: AttachmentSource) => void;
    onRemove?: (attachment: TaskAttachment) => void;
    onRemovePending?: (index: number) => void;
}

const ADD_SOURCES: { source: AttachmentSource; label: string; icon: typeof Camera }[] = [
    { source: 'camera', label: t.attachmentCamera, icon: Camera },
    { source: 'library', label: t.attachmentPhotos, icon: ImagePlus },
    { source: 'document', label: t.attachmentFiles, icon: Paperclip },
];

const AttachmentsSection = ({ attachments, pendingFiles = [], pendingNote, canUpload, canRemove, uploadProgress, onAdd, onRemove, onRemovePending }: Props) => {
    const isUploading = !!uploadProgress;

    const items: AttachmentListItem[] = [
        ...attachments.map((attachment) => ({
            key: attachment.path || attachment.url,
            name: attachment.name,
            type: attachment.type,
            size: attachment.size,
            uri: attachment.url,
            isPending: false,
            onRemove: canRemove && onRemove ? () => onRemove(attachment) : undefined,
        })),
        ...pendingFiles.map((file, index) => ({
            key: `pending-${file.pickId}`,
            name: file.name,
            type: file.mimeType,
            size: file.size,
            uri: file.localUri,
            isPending: true,
            onRemove: onRemovePending ? () => onRemovePending(index) : undefined,
        })),
    ];

    return (
        <View style={styles.wrap}>
            <AppText variant="title">{t.taskAttachments}</AppText>

            {items.length === 0 && (
                <AppText variant="small" tone="soft">
                    {t.attachmentsEmpty}
                </AppText>
            )}

            <AttachmentList items={items} />

            {pendingFiles.length > 0 && !!pendingNote && (
                <AppText variant="caption" tone="muted">
                    {pendingNote}
                </AppText>
            )}

            {uploadProgress && <UploadProgressRow progress={uploadProgress} />}

            {canUpload && (
                <View style={styles.addRow}>
                    {ADD_SOURCES.map(({ source, label, icon: Icon }) => (
                        <View key={source} style={styles.addButton}>
                            <Button
                                label={label}
                                variant="soft"
                                size="sm"
                                onPress={() => onAdd(source)}
                                disabled={isUploading}
                                icon={<Icon size={16} color={colors.primaryDark} />}
                            />
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
};

export default AttachmentsSection;
