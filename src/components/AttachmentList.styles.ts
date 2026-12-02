import { StyleSheet } from 'react-native';
import { colors, radius, space, touchMin } from '../theme/tokens';

const THUMBNAIL_SIZE = 76;
const COMPACT_THUMBNAIL_SIZE = 60;
const REMOVE_BADGE_SIZE = 22;

export const styles = StyleSheet.create({
    wrap: { gap: space.sm },
    thumbnails: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    thumbnailSlot: { width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE },
    thumbnailSlotCompact: { width: COMPACT_THUMBNAIL_SIZE, height: COMPACT_THUMBNAIL_SIZE },
    thumbnail: { width: '100%', height: '100%', borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.track },
    thumbnailImage: { width: '100%', height: '100%' },
    pending: { opacity: 0.65, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary },
    removeBadge: {
        position: 'absolute',
        top: -6,
        right: -6,
        width: REMOVE_BADGE_SIZE,
        height: REMOVE_BADGE_SIZE,
        borderRadius: REMOVE_BADGE_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.text,
    },
    fileRow: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, backgroundColor: colors.field, paddingLeft: space.md },
    fileInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, minHeight: touchMin },
    fileText: { flex: 1, minWidth: 0 },
    removeButton: { width: touchMin, height: touchMin, alignItems: 'center', justifyContent: 'center' },
});
