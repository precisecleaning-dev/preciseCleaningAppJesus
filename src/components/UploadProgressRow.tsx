import { ActivityIndicator, View } from 'react-native';
import { fmt, t } from '../constants/strings';
import type { UploadProgress } from '../services/attachmentFilesService';
import { colors } from '../theme/tokens';
import AppText from './ui/AppText';
import { styles } from './UploadProgressRow.styles';

interface Props {
    progress: UploadProgress;
}

/** "Uploading 1/3 · photo.jpg · 40%" with a spinner. */
const UploadProgressRow = ({ progress }: Props) => (
    <View style={styles.row}>
        <ActivityIndicator color={colors.primary} />
        <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.text}>
            {fmt(t.attachmentUploading, { position: progress.position, total: progress.total, name: progress.fileName, percent: Math.round(progress.progress * 100) })}
        </AppText>
    </View>
);

export default UploadProgressRow;
