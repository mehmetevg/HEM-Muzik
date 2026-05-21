export type HesapIstekModu = 'signin' | 'signup';
export type MuzikProfilHedefi = {
  section: 'settings' | 'music' | 'info';
  tab?: 'artists' | 'blocked';
};

export const MUZIK_HESAP_ISTEK_OLAYI = 'music-account-request';
export const MUZIK_PROFIL_HEDEF_OLAYI = 'music-profile-target';
