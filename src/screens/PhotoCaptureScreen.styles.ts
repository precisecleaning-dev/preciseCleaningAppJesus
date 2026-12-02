import { StyleSheet } from 'react-native';
import { colors, radius, space, touchMin } from '../theme/tokens';

const THUMB = 60;
const SHUTTER = 76;
const SHUTTER_INNER = 60;

export const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.cameraBackground },
    camera: { ...StyleSheet.absoluteFill },
    topBar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingBottom: space.sm, backgroundColor: colors.cameraPanel },
    title: { flex: 1 },
    roundButton: { width: touchMin, height: touchMin, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glass },
    flashButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xxs,
        minHeight: touchMin,
        paddingHorizontal: space.sm,
        borderRadius: radius.pill,
        backgroundColor: colors.glass,
    },
    spacer: { flex: 1 },
    bottomPanel: { gap: space.sm, paddingTop: space.sm, paddingHorizontal: space.md, backgroundColor: colors.cameraPanel },
    thumbs: { gap: space.xs, minHeight: THUMB },
    thumb: { width: THUMB, height: THUMB, borderRadius: radius.sm, backgroundColor: colors.glass },
    removeThumb: {
        position: 'absolute',
        top: 2,
        right: 2,
        width: 22,
        height: 22,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.overlay,
    },
    controls: { flexDirection: 'row', alignItems: 'center' },
    controlSide: { flex: 1 },
    doneSide: { flex: 1, alignItems: 'flex-end' },
    shutter: { width: SHUTTER, height: SHUTTER, borderRadius: radius.pill, borderWidth: 4, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
    shutterInner: { width: SHUTTER_INNER, height: SHUTTER_INNER, borderRadius: radius.pill, backgroundColor: colors.white },
    shutterBusy: { opacity: 0.5 },
    permission: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, paddingHorizontal: space.xl },
});
