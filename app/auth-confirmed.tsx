import { Sky } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

function parseAuthTokens(url: string) {
  const queryIndex = url.indexOf('?');
  const hashIndex = url.indexOf('#');
  const queryPart = queryIndex >= 0 ? url.slice(queryIndex + 1, hashIndex >= 0 ? hashIndex : undefined) : '';
  const hashPart = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';
  const params = new URLSearchParams([queryPart, hashPart].filter(Boolean).join('&'));

  return {
    accessToken: params.get('access_token'),
    refreshToken: params.get('refresh_token'),
    error: params.get('error_description') ?? params.get('error'),
    type: params.get('type'),
  };
}

export default function AuthConfirmedScreen() {
  const router = useRouter();
  const incomingUrl = Linking.useURL();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Mail doğrulanıyor...');

  const tokenPayload = useMemo(() => {
    if (!incomingUrl) return null;
    return parseAuthTokens(incomingUrl);
  }, [incomingUrl]);

  useEffect(() => {
    let isMounted = true;

    const completeAuth = async () => {
      const initialUrl = incomingUrl ?? (await Linking.getInitialURL());
      if (!initialUrl) {
        if (!isMounted) return;
        setStatus('success');
        setMessage('Mail doğrulama başarılı.');
        return;
      }

      const { accessToken, refreshToken, error } = parseAuthTokens(initialUrl);

      if (error) {
        if (!isMounted) return;
        setStatus('error');
        setMessage('Mail doğrulandı ama oturum açılırken küçük bir sorun oluştu.');
        return;
      }

      if (supabase && accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (sessionError) {
          if (!isMounted) return;
          setStatus('error');
          setMessage('Mail doğrulandı ama oturum açılamadı.');
          return;
        }
      }

      if (!isMounted) return;
      setStatus('success');
      setMessage('Mail doğrulama başarılı.');
    };

    completeAuth().catch(() => {
      if (!isMounted) return;
      setStatus('error');
      setMessage('Doğrulama ekranı açıldı ama bağlantı tamamlanamadı.');
    });

    return () => {
      isMounted = false;
    };
  }, [incomingUrl, tokenPayload]);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{status === 'error' ? 'Bir sorun oldu' : 'Mail Doğrulandı'}</Text>
        <Text style={styles.message}>{message}</Text>
        <Pressable style={styles.button} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.buttonText}>Ana Sayfaya Dön</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Sky.page,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    padding: 22,
    gap: 14,
  },
  title: {
    color: Sky.text,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  message: {
    color: Sky.textMuted,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 22,
  },
  button: {
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: Sky.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: Sky.surface,
    fontSize: 15,
    fontWeight: '900',
  },
});
