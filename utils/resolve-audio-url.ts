/**
 * Kısa URL veya yönlendirmeli kaynaklarda expo-av bazen doğrudan ses dosyasını açamaz.
 * Son URL'yi takip eder; HTML sayfasına düşerse orijinal adresi döner.
 */
export async function resolveAudioUrl(url: string): Promise<string> {
  const trimmed = url.trim();
  if (!trimmed.startsWith('http')) return trimmed;

  const tryHead = async () => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 12000);
    try {
      const res = await fetch(trimmed, {
        method: 'HEAD',
        redirect: 'follow',
        signal: ac.signal,
      });
      clearTimeout(timer);
      const finalUrl = res.url || trimmed;
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html')) return trimmed;
      return finalUrl;
    } catch {
      clearTimeout(timer);
      throw new Error('head failed');
    }
  };

  const tryGetRange = async () => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 12000);
    try {
      const res = await fetch(trimmed, {
        method: 'GET',
        redirect: 'follow',
        signal: ac.signal,
        headers: { Range: 'bytes=0-0' },
      });
      clearTimeout(timer);
      const finalUrl = res.url || trimmed;
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html')) return trimmed;
      return finalUrl;
    } catch {
      clearTimeout(timer);
      return trimmed;
    }
  };

  try {
    return await tryHead();
  } catch {
    return tryGetRange();
  }
}
