import { useIsFocused, usePreventRemove } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions, type FlashMode } from 'expo-camera';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Camera, Zap, ZapOff, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../components/ui/AppText';
import Button from '../components/ui/Button';
import Touchable from '../components/ui/Touchable';
import { fmt, t } from '../constants/strings';
import { usePhotoQueue } from '../context/PhotoQueueContext';
import { MAX_CAPTURED_PHOTOS, usePhotoCapture } from '../hooks/usePhotoCapture';
import type { RootStackParams } from '../navigation/types';
import { colors, space } from '../theme/tokens';
import { confirmAction } from '../utils/confirm';
import { errorCode } from '../utils/ids';
import { styles } from './PhotoCaptureScreen.styles';

type Props = NativeStackScreenProps<RootStackParams, 'PhotoCapture'>;

type CaptureFlash = Exclude<FlashMode, 'screen'>;

const NEXT_FLASH: Record<CaptureFlash, CaptureFlash> = { off: 'auto', auto: 'on', on: 'off' };
const FLASH_LABELS: Record<CaptureFlash, string> = { off: t.captureFlashOff, auto: t.captureFlashAuto, on: t.captureFlashOn };

/** In-app camera: take many photos in a row, review them, and add them all to Before or After with Done. */
const PhotoCaptureScreen = ({ route, navigation }: Props) => {
    const target = route.params;
    const insets = useSafeAreaInsets();
    const isFocused = useIsFocused();
    const [permission, requestPermission] = useCameraPermissions();
    const cameraRef = useRef<CameraView>(null);
    const [isCameraReady, setCameraReady] = useState(false);
    const [flash, setFlash] = useState<CaptureFlash>('off');
    const { enqueue } = usePhotoQueue();
    const { photoUris, isSaving, hasReachedLimit, takePhoto, removePhoto, discardAll } = usePhotoCapture();
    // Set when Done hands the photos over: leaving then must not ask to discard them.
    const hasHandedOver = useRef(false);

    const shouldAskFirst = permission?.status === 'undetermined' && permission.canAskAgain;
    useEffect(() => {
        if (shouldAskFirst) requestPermission();
    }, [shouldAskFirst, requestPermission]);

    usePreventRemove(photoUris.length > 0, ({ data }) => {
        if (hasHandedOver.current) {
            navigation.dispatch(data.action);
            return;
        }
        confirmAction(t.captureDiscardTitle, fmt(t.captureDiscardBody, { count: photoUris.length }), t.captureDiscard, t.cancel, true).then((isConfirmed) => {
            if (!isConfirmed) return;
            discardAll();
            navigation.dispatch(data.action);
        });
    });

    const handleShutterPress = async () => {
        const isTaken = await takePhoto(cameraRef.current);
        if (!isTaken) Alert.alert(t.error, t.captureError);
    };

    const handleDonePress = () => {
        hasHandedOver.current = true;
        enqueue(target, photoUris).catch((error: unknown) => {
            console.error('Error adding photos:', error);
            Alert.alert(t.error, `${t.uploadError}\n${errorCode(error)}`);
        });
        navigation.goBack();
    };

    const kindLabel = target.kind === 'before' ? t.before : t.after;
    const isGranted = !!permission?.granted;

    const topBar = (
        <View style={[styles.topBar, { paddingTop: insets.top + space.xs }]}>
            <Touchable onPress={() => navigation.goBack()} style={styles.roundButton} accessibilityLabel={t.close}>
                <X size={24} color={colors.white} />
            </Touchable>
            <AppText variant="title" tone="inverse" style={styles.title} numberOfLines={1}>
                {fmt(t.captureTitle, { kind: kindLabel, count: photoUris.length })}
            </AppText>
            {isGranted && (
                <Touchable onPress={() => setFlash(NEXT_FLASH[flash])} style={styles.flashButton} accessibilityLabel={fmt(t.captureFlash, { mode: FLASH_LABELS[flash] })}>
                    {flash === 'off' ? <ZapOff size={18} color={colors.white} /> : <Zap size={18} color={colors.white} />}
                    <AppText variant="caption" tone="inverse">
                        {FLASH_LABELS[flash]}
                    </AppText>
                </Touchable>
            )}
        </View>
    );

    if (!isGranted) {
        return (
            <View style={styles.screen}>
                <StatusBar style="light" />
                {topBar}
                <View style={styles.permission}>
                    {!permission ? (
                        <ActivityIndicator color={colors.white} />
                    ) : (
                        <>
                            <Camera size={40} color={colors.white} />
                            <AppText variant="body" tone="inverse" center>
                                {t.cameraDenied}
                            </AppText>
                            <Button
                                label={permission.canAskAgain ? t.captureAllowCamera : t.openSettings}
                                onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
                            />
                        </>
                    )}
                </View>
            </View>
        );
    }

    return (
        <View style={styles.screen}>
            <StatusBar style="light" />
            {isFocused && (
                <CameraView
                    ref={cameraRef}
                    style={styles.camera}
                    facing="back"
                    mode="picture"
                    flash={flash}
                    animateShutter={false}
                    responsiveOrientationWhenOrientationLocked
                    onCameraReady={() => setCameraReady(true)}
                />
            )}
            {topBar}
            <View style={styles.spacer} />
            <View style={[styles.bottomPanel, { paddingBottom: insets.bottom + space.sm }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
                    {photoUris.map((photoUri) => (
                        <View key={photoUri}>
                            <Image source={{ uri: photoUri }} style={styles.thumb} contentFit="cover" />
                            <Touchable onPress={() => removePhoto(photoUri)} style={styles.removeThumb} hitSlop={8} accessibilityLabel={t.captureRemove}>
                                <X size={14} color={colors.white} />
                            </Touchable>
                        </View>
                    ))}
                </ScrollView>
                {hasReachedLimit && (
                    <AppText variant="caption" tone="inverse" center>
                        {fmt(t.captureLimit, { max: MAX_CAPTURED_PHOTOS })}
                    </AppText>
                )}
                <View style={styles.controls}>
                    <View style={styles.controlSide} />
                    <Touchable
                        onPress={handleShutterPress}
                        disabled={!isCameraReady || isSaving || hasReachedLimit}
                        haptic="medium"
                        style={[styles.shutter, (isSaving || hasReachedLimit) && styles.shutterBusy]}
                        accessibilityLabel={t.captureShutter}
                    >
                        <View style={styles.shutterInner} />
                    </Touchable>
                    <View style={styles.doneSide}>
                        {photoUris.length > 0 && <Button label={fmt(t.captureDone, { count: photoUris.length })} size="sm" onPress={handleDonePress} />}
                    </View>
                </View>
            </View>
        </View>
    );
};

export default PhotoCaptureScreen;
