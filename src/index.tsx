import React from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet
} from 'react-native';
import { createStore, createStateHook, createActionsHook } from 'react-sweet-state';
import { AntDesign } from '@expo/vector-icons';
import map from 'lodash/map';
import noop from 'lodash/noop';
import { useAppTheme, AppThemeColors } from '@codexporer.io/expo-app-theme';
import { Dialog } from '@codexporer.io/expo-dialog';
import { Button, ButtonVariant, ButtonSize } from '@codexporer.io/expo-button';

export enum MessageDialogType {
    None = 'none',
    Info = 'info',
    Warning = 'warning',
    Error = 'error',
}

export interface MessageDialogActionOption {
    id?: string | number;
    text: string;
    handler?: () => void;
    color?: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    isDisabled?: boolean;
}

export interface OpenMessageDialogOptions {
    title?: string;
    message?: string;
    renderContent?: (() => React.ReactNode) | null;
    type?: MessageDialogType;
    actions?: MessageDialogActionOption[];
    onOpen?: (() => void) | null;
    onClose?: (() => void) | null;
    customConfig?: Record<string, unknown> | null;
}

export interface UpdateMessageDialogOptions {
    title?: string;
    message?: string;
    renderContent?: (() => React.ReactNode) | null;
    type?: MessageDialogType | null;
    actions?: MessageDialogActionOption[];
    customConfig?: Record<string, unknown> | null;
}

export interface MessageDialogState {
    isOpen: boolean;
    title: string;
    message: string;
    renderContent: (() => React.ReactNode) | null;
    type: MessageDialogType;
    actions: MessageDialogActionOption[];
    onOpen: (() => void) | null;
    onClose: (() => void) | null;
    customConfig: Record<string, unknown> | null;
}

const initialState: MessageDialogState = {
    isOpen: false,
    title: '',
    message: '',
    renderContent: null,
    type: MessageDialogType.None,
    actions: [],
    onOpen: null,
    onClose: null,
    customConfig: null
};

export const Store = createStore({
    initialState,
    actions: {
        open: ({
            title = '',
            message = '',
            renderContent = null,
            type = MessageDialogType.None,
            actions = [],
            onOpen = null,
            onClose = null,
            customConfig = null
        }: OpenMessageDialogOptions = {}) => ({ getState, setState }: { getState: () => MessageDialogState; setState: (state: Partial<MessageDialogState>) => void }) => {
            const { isOpen } = getState();
            if (isOpen) {
                return;
            }

            setState({
                isOpen: true,
                title,
                message,
                renderContent,
                type,
                actions,
                onOpen,
                onClose,
                customConfig
            });
            onOpen?.();
        },
        updateState: ({
            title = '',
            message = '',
            renderContent = null,
            type = null,
            actions = [],
            customConfig = null
        }: UpdateMessageDialogOptions = {}) => ({ getState, setState }: { getState: () => MessageDialogState; setState: (state: Partial<MessageDialogState>) => void }) => {
            const {
                isOpen,
                type: previousType,
                customConfig: previousCustomConfig
            } = getState();
            if (!isOpen) {
                return;
            }

            setState({
                title,
                message,
                renderContent,
                type: type ?? previousType,
                actions,
                customConfig: (previousCustomConfig || customConfig) ? {
                    ...(previousCustomConfig ?? {}),
                    ...(customConfig ?? {})
                } : null
            });
        },
        close: () => ({ getState, setState }: { getState: () => MessageDialogState; setState: (state: Partial<MessageDialogState>) => void }) => {
            const { isOpen, onClose, actions: oldActions } = getState();
            if (!isOpen) {
                return;
            }

            const actions = map(oldActions, (action: MessageDialogActionOption) => ({
                ...action,
                handler: noop
            }));
            setState({
                isOpen: false,
                actions,
                onOpen: null,
                onClose: null
            });
            onClose?.();
        }
    },
    name: 'MessageDialogActions'
});

export const useMessageDialogState = createStateHook(Store);

export const useMessageDialogCustomConfig = createStateHook(Store, {
    selector: state => state.customConfig
});

export const useMessageDialogActions = createActionsHook(Store);

const getTypeColor = (type: MessageDialogType, theme: AppThemeColors): string => {
    switch (type) {
        case MessageDialogType.Info:
            return theme.info || theme.primary;
        case MessageDialogType.Warning:
            return theme.warning;
        case MessageDialogType.Error:
            return theme.error;
        case MessageDialogType.None:
        default:
            return theme.text;
    }
};

const iconsMap: Record<MessageDialogType, React.FC<{ theme: AppThemeColors }>> = {
    [MessageDialogType.None]: () => null,
    [MessageDialogType.Info]: ({ theme }) => (
        <AntDesign
            name="info-circle"
            size={24}
            color={getTypeColor(MessageDialogType.Info, theme)}
        />
    ),
    [MessageDialogType.Warning]: ({ theme }) => (
        <AntDesign
            name="warning"
            size={24}
            color={getTypeColor(MessageDialogType.Warning, theme)}
        />
    ),
    [MessageDialogType.Error]: ({ theme }) => (
        <AntDesign
            name="exclamation-circle"
            size={24}
            color={getTypeColor(MessageDialogType.Error, theme)}
        />
    )
};

export const MessageDialog: React.FC = () => {
    const { isOpen, title, message, renderContent, type, actions } = useMessageDialogState();
    const { close } = useMessageDialogActions();
    const theme = useAppTheme();
    const Icon = iconsMap[type] || iconsMap[MessageDialogType.None];

    return (
        <Dialog
            visible={isOpen}
            onDismiss={close}
            dismissOnBackdropPress={false}
            dismissOnHardwareBackPress={true}
        >
            {!!title && (
                <View style={styles.titleRow}>
                    <Icon theme={theme} />
                    <Text
                        style={[
                            styles.titleText,
                            {
                                color: getTypeColor(type, theme),
                                marginLeft: type !== MessageDialogType.None ? 10 : 0
                            }
                        ]}
                    >
                        {title}
                    </Text>
                </View>
            )}
            <ScrollView style={styles.content} bounces={false}>
                {renderContent ? (
                    renderContent()
                ) : (
                    <Text style={[styles.messageText, { color: theme.text }]}>
                        {message}
                    </Text>
                )}
            </ScrollView>
            {actions?.length > 0 && (
                <View style={styles.actionsContainer}>
                    {map(
                        actions,
                        ({
                            id,
                            handler,
                            text,
                            variant,
                            size,
                            isDisabled
                        }: MessageDialogActionOption, index: number) => (
                            <Button
                                key={id || index}
                                title={text}
                                onPress={handler}
                                variant={variant || ButtonVariant.Secondary}
                                size={size || ButtonSize.Small}
                                disabled={isDisabled}
                            />
                        )
                    )}
                </View>
            )}
        </Dialog>
    );
};

const styles = StyleSheet.create({
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16
    },
    titleText: {
        fontSize: 18,
        fontWeight: '700',
        flexShrink: 1
    },
    content: {
        flexShrink: 1,
        marginBottom: 20
    },
    messageText: {
        fontSize: 15,
        fontWeight: '400',
        lineHeight: 22
    },
    actionsContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 16,
    }
});

export default MessageDialog;
