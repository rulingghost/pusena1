import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';

type AlertButton = {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};

type AlertState = {
  title: string;
  message?: string;
  buttons: AlertButton[];
};

type ShowFn = (title: string, message?: string, buttons?: AlertButton[]) => void;

const AlertCtx = createContext<ShowFn>(() => {});

export function useAppAlert() {
  return useContext(AlertCtx);
}

export function AppAlertProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const [state, setState] = useState<AlertState | null>(null);

  const show = useCallback<ShowFn>((title, message, buttons) => {
    const list = buttons?.length ? buttons : [{ text: 'Tamam', style: 'default' as const }];
    setState({ title, message, buttons: list });
  }, []);

  const close = useCallback((btn?: AlertButton) => {
    setState(null);
    btn?.onPress?.();
  }, []);

  React.useEffect(() => {
    const original = Alert.alert;
    Alert.alert = ((title: string, message?: string, buttons?: AlertButton[]) => {
      show(title, message, buttons);
    }) as typeof Alert.alert;
    return () => {
      Alert.alert = original;
    };
  }, [show]);

  const value = useMemo(() => show, [show]);

  return (
    <AlertCtx.Provider value={value}>
      {children}
      <Modal visible={!!state} transparent animationType="fade" onRequestClose={() => close()}>
        <View style={styles.overlay}>
          <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
            <View style={[styles.accent, { backgroundColor: colors.primary }]} />
            <Text style={[styles.title, { color: colors.text }]}>{state?.title}</Text>
            {state?.message ? (
              <Text style={[styles.message, { color: colors.textSecondary }]}>{state.message}</Text>
            ) : null}
            <View style={styles.actions}>
              {state?.buttons.map((btn, idx) => {
                const destructive = btn.style === 'destructive';
                const cancel = btn.style === 'cancel';
                const primary =
                  !destructive && !cancel && (state.buttons.length === 1 || idx === state.buttons.length - 1);
                return (
                  <Pressable
                    key={`${btn.text}-${idx}`}
                    onPress={() => close(btn)}
                    style={[
                      styles.btn,
                      primary && { backgroundColor: colors.primary },
                      destructive && { backgroundColor: colors.danger },
                      cancel && {
                        backgroundColor: colors.background,
                        borderWidth: 1,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.btnText,
                        { color: primary || destructive ? '#FFFFFF' : colors.text },
                      ]}
                    >
                      {btn.text}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </AlertCtx.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(22, 16, 18, 0.48)',
    justifyContent: 'center',
    padding: 26,
  },
  card: {
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    borderWidth: 1,
  },
  accent: {
    height: 3,
    width: 36,
    borderRadius: 2,
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontFamily: Fonts.serifSemiBold,
  },
  message: {
    fontSize: 14,
    fontFamily: Fonts.sansRegular,
    lineHeight: 21,
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 18,
  },
  btn: {
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansBold,
  },
});
