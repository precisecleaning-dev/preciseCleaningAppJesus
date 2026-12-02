import { StyleSheet } from 'react-native';
import { space } from '../theme/tokens';

export const styles = StyleSheet.create({
    wrap: { gap: space.sm },
    addRow: { flexDirection: 'row', gap: space.xs },
    addButton: { flex: 1 },
});
