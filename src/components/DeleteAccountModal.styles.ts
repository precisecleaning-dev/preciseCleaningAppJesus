import { StyleSheet } from 'react-native';
import { colors, space, touchMin } from '../theme/tokens';

export const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm },
    title: { flex: 1 },
    closeButton: { width: touchMin, height: touchMin, alignItems: 'center', justifyContent: 'center' },
    content: { paddingHorizontal: space.md, paddingBottom: space.xl, gap: space.md },
    consequences: { gap: space.xs },
    actions: { gap: space.sm, marginTop: space.sm },
});
