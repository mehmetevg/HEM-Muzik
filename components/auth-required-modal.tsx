import { Sky } from '@/constants/theme';
import { useMusicPlayer } from '@/providers/music-player-provider';
import { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

export type GirisGerekliNedeni = 'favorite' | 'playlist' | 'block';

type GirisGerekliModalOzellikleri = {
  visible: boolean;
  reason: GirisGerekliNedeni;
  onClose: () => void;
  onSignIn: () => void;
  onSignUp: () => void;
};

const METINLER: Record<GirisGerekliNedeni, { title: string; message: string; watermark: string }> = {
  favorite: {
    title: 'Üzgünüm',
    message: 'Giriş yapmadan bu şarkıyı favorilere ekleyemezsin.',
    watermark: '\u{2764}\u{FE0F}',
  },
  playlist: {
    title: 'Bir adım daha var',
    message: 'Çalma listesi oluşturabilmen için giriş yapman gerekiyor.',
    watermark: '\u{1F4FC}',
  },
  block: {
    title: 'Üzgünüm',
    message: 'Giriş yapmadan bu şarkıyı dinlemeye engel olamazsın.',
    watermark: '\u{1F6AB}',
  },
};

export function GirisGerekliModal({
  visible,
  reason,
  onClose,
  onSignIn,
  onSignUp,
}: GirisGerekliModalOzellikleri) {
  const { activeThemeId } = useMusicPlayer();
  const stiller = useMemo(() => stilleriOlustur(activeThemeId), [activeThemeId]);
  const metin = METINLER[reason];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={stiller.backdrop}>
        <Pressable style={stiller.backdropTapArea} onPress={onClose} />
        <View style={stiller.card}>
          <Text style={stiller.watermark}>{metin.watermark}</Text>
          <Pressable onPress={onClose} style={stiller.closeButton}>
            <Text style={stiller.closeText}>X</Text>
          </Pressable>
          <Text style={stiller.title}>{metin.title}</Text>
          <Text style={stiller.message}>{metin.message}</Text>
          <View style={stiller.actions}>
            <Pressable style={[stiller.actionButton, stiller.secondaryButton]} onPress={onSignIn}>
              <Text style={[stiller.actionText, stiller.secondaryText]}>Giriş Yap</Text>
            </Pressable>
            <Pressable style={stiller.actionButton} onPress={onSignUp}>
              <Text style={stiller.actionText}>Üye Ol</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const stilleriOlustur = (temaAnahtari: string) => {
  void temaAnahtari;
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(90, 46, 14, 0.24)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    backdropTapArea: {
      ...StyleSheet.absoluteFillObject,
    },
    card: {
      width: '100%',
      maxWidth: 360,
      borderRadius: 24,
      paddingTop: 24,
      paddingRight: 22,
      paddingBottom: 20,
      paddingLeft: 22,
      overflow: 'hidden',
      backgroundColor: Sky.surfaceCard,
      borderWidth: 1,
      borderColor: Sky.borderSoft,
      shadowColor: Sky.shadow,
      shadowOpacity: 0.2,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 12 },
      elevation: 10,
      alignSelf: 'center',
    },
    watermark: {
      position: 'absolute',
      right: -6,
      bottom: -10,
      fontSize: 120,
      opacity: 0.12,
    },
    closeButton: {
      position: 'absolute',
      top: 14,
      right: 14,
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Sky.surface,
      borderWidth: 1,
      borderColor: Sky.borderSoft,
    },
    closeText: {
      color: Sky.textMuted,
      fontSize: 15,
      fontWeight: '900',
    },
    title: {
      color: Sky.text,
      fontSize: 22,
      fontWeight: '900',
      marginRight: 36,
    },
    message: {
      color: Sky.textMuted,
      fontSize: 15,
      lineHeight: 22,
      marginTop: 10,
      marginRight: 14,
    },
    actions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 22,
    },
    actionButton: {
      flex: 1,
      minHeight: 46,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Sky.accent,
      paddingHorizontal: 14,
    },
    secondaryButton: {
      backgroundColor: Sky.surface,
      borderWidth: 1,
      borderColor: Sky.borderSoft,
    },
    actionText: {
      color: Sky.surface,
      fontSize: 14,
      fontWeight: '900',
    },
    secondaryText: {
      color: Sky.text,
    },
  });
};
