import { Image } from 'expo-image';
import { FileText, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { t } from '../constants/strings';
import { isImageType } from '../services/attachmentFilesService';
import { colors } from '../theme/tokens';
import { formatFileSize } from '../utils/fileSize';
import { styles } from './AttachmentList.styles';
import PhotoViewer from './PhotoViewer';
import AppText from './ui/AppText';
import Touchable from './ui/Touchable';

/** One file to show: saved (uri = download URL) or picked and not uploaded yet (uri = local file). */
export interface AttachmentListItem {
    key: string;
    name: string;
    type: string;
    size: number;
    uri: string;
    isPending: boolean;
    onRemove?: () => void;
}

export type AttachmentListSize = 'regular' | 'compact';

interface Props {
    items: AttachmentListItem[];
    size?: AttachmentListSize;
}

const openFile = (url: string) => Linking.openURL(url).catch(() => Alert.alert(t.error, t.attachmentOpenError));

/** Images as thumbnails (tap → full screen) and other files as rows (tap → open). Each item can have a remove ✕. */
const AttachmentList = ({ items, size = 'regular' }: Props) => {
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);
    const images = items.filter((item) => isImageType(item.type));
    const files = items.filter((item) => !isImageType(item.type));

    if (items.length === 0) return null;

    return (
        <View style={styles.wrap}>
            {images.length > 0 && (
                <View style={styles.thumbnails}>
                    {images.map((image, imageIndex) => (
                        <View key={image.key} style={size === 'compact' ? styles.thumbnailSlotCompact : styles.thumbnailSlot}>
                            <Touchable onPress={() => setViewerIndex(imageIndex)} accessibilityLabel={image.name} style={[styles.thumbnail, image.isPending && styles.pending]}>
                                <Image source={{ uri: image.uri }} style={styles.thumbnailImage} contentFit="cover" />
                            </Touchable>
                            {image.onRemove && (
                                <Touchable onPress={image.onRemove} style={styles.removeBadge} accessibilityLabel={t.attachmentRemove} hitSlop={8}>
                                    <X size={14} color={colors.white} />
                                </Touchable>
                            )}
                        </View>
                    ))}
                </View>
            )}

            {files.map((file) => (
                <View key={file.key} style={[styles.fileRow, file.isPending && styles.pending]}>
                    <Touchable onPress={() => (file.isPending ? undefined : openFile(file.uri))} style={styles.fileInfo} accessibilityLabel={file.name}>
                        <FileText size={20} color={colors.primary} />
                        <View style={styles.fileText}>
                            <AppText variant="body" numberOfLines={1}>
                                {file.name}
                            </AppText>
                            {!!file.size && (
                                <AppText variant="caption" tone="muted">
                                    {formatFileSize(file.size)}
                                </AppText>
                            )}
                        </View>
                    </Touchable>
                    {file.onRemove && (
                        <Touchable onPress={file.onRemove} style={styles.removeButton} accessibilityLabel={t.attachmentRemove}>
                            <X size={18} color={colors.textMuted} />
                        </Touchable>
                    )}
                </View>
            ))}

            <PhotoViewer uris={images.map((image) => image.uri)} index={viewerIndex} onClose={() => setViewerIndex(null)} />
        </View>
    );
};

export default AttachmentList;
