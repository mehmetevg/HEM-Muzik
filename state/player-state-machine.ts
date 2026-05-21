import { MOCK_TRACKS } from '@/constants/mock-tracks';
import { PlayerSnapshot as OynaticiAnlikDurumu } from '@/types/player';

type KipAdi = OynaticiAnlikDurumu['mode'];
type Dinleyici = (anlikDurum: OynaticiAnlikDurumu) => void;

abstract class CalmaDurumu {
  constructor(protected readonly baglam: MuzikOynaticiMakinesi) {}

  abstract readonly kip: KipAdi;
  abstract readonly durumMetni: string;

  giriste() {}
  cikista() {}

  oynat() {}
  duraklat() {}
  sonraki() {
    this.baglam.sarkiDegistir(1);
  }
  onceki() {
    this.baglam.oncekiSarkiyiGeriYukle();
  }
}

class HazirDurumu extends CalmaDurumu {
  readonly kip = 'idle';
  readonly durumMetni = 'Hazır - oynatmak için tuşa bas';

  oynat() {
    this.baglam.durumaGec('buffering');
  }
}

class ArabellegeAlmaDurumu extends CalmaDurumu {
  readonly kip = 'buffering';
  readonly durumMetni = 'Bağlanıyor...';
  private zamanAsimi?: ReturnType<typeof setTimeout>;

  giriste() {
    this.zamanAsimi = setTimeout(() => {
      this.baglam.durumaGec('playing');
    }, 800);
  }

  cikista() {
    if (this.zamanAsimi) {
      clearTimeout(this.zamanAsimi);
      this.zamanAsimi = undefined;
    }
  }

  duraklat() {
    this.baglam.durumaGec('paused');
  }
}

class CaliyorDurumu extends CalmaDurumu {
  readonly kip = 'playing';
  readonly durumMetni = 'Şimdi çalıyor';

  duraklat() {
    this.baglam.durumaGec('paused');
  }

  sonraki() {
    this.baglam.sarkiDegistir(1, true);
  }

  onceki() {
    this.baglam.oncekiSarkiyiGeriYukle(true);
  }
}

class DuraklatildiDurumu extends CalmaDurumu {
  readonly kip = 'paused';
  readonly durumMetni = 'Duraklatıldı';

  oynat() {
    this.baglam.durumaGec('buffering');
  }
}

export class MuzikOynaticiMakinesi {
  private readonly kuyruk = MOCK_TRACKS;
  private sarkiSirasi = 0;
  private oynatmaSirasi = MOCK_TRACKS.map((_, index) => index);
  private dinlemeGecmisi: number[] = [];
  private ilerlemeSaniyesi = 0;
  private karisikCal = false;
  private tekrarAcik = false;
  private dinleyiciler = new Set<Dinleyici>();
  private durum: CalmaDurumu;

  constructor() {
    this.durum = new HazirDurumu(this);
  }

  anlikDurumuGetir(): OynaticiAnlikDurumu {
    return {
      mode: this.durum.kip,
      statusText: this.durum.durumMetni,
      trackIndex: this.sarkiSirasi,
      progressSec: this.ilerlemeSaniyesi,
      isShuffle: this.karisikCal,
      isRepeat: this.tekrarAcik,
      currentTrack: this.kuyruk[this.sarkiSirasi],
      queue: this.kuyruk,
      playbackOrder: this.oynatmaSirasi,
    };
  }

  dinleyiciEkle(dinleyici: Dinleyici) {
    this.dinleyiciler.add(dinleyici);
    dinleyici(this.anlikDurumuGetir());
    return () => {
      this.dinleyiciler.delete(dinleyici);
    };
  }

  temizle() {
    // Makinede arkada calisan ek bir zamanlayici kalmaz.
  }

  getSnapshot() {
    return this.anlikDurumuGetir();
  }

  subscribe(dinleyici: Dinleyici) {
    return this.dinleyiciEkle(dinleyici);
  }

  dispose() {
    this.temizle();
  }

  oynat() {
    this.durum.oynat();
    this.yayinla();
  }

  duraklat() {
    this.durum.duraklat();
    this.yayinla();
  }

  oynatmayiDegistir() {
    if (this.durum.kip === 'playing') {
      this.duraklat();
      return;
    }

    this.oynat();
  }

  sonraki() {
    this.durum.sonraki();
    this.yayinla();
  }

  onceki() {
    this.durum.onceki();
    this.yayinla();
  }

  oncekiSarkiyiGeriYukle(calmayiKoru = false) {
    let oncekiSira = this.dinlemeGecmisi.pop();

    while (oncekiSira !== undefined && oncekiSira === this.sarkiSirasi) {
      oncekiSira = this.dinlemeGecmisi.pop();
    }

    if (oncekiSira === undefined) {
      this.sarkiDegistir(-1, calmayiKoru);
      return;
    }

    this.sarkiSirasi = oncekiSira;
    this.ilerlemeSaniyesi = 0;

    if (calmayiKoru) {
      this.durumaGec('buffering');
    } else {
      this.yayinla();
    }
  }

  durumaGec(kip: KipAdi) {
    this.durum.cikista();

    switch (kip) {
      case 'buffering':
        this.durum = new ArabellegeAlmaDurumu(this);
        break;
      case 'playing':
        this.durum = new CaliyorDurumu(this);
        break;
      case 'paused':
        this.durum = new DuraklatildiDurumu(this);
        break;
      default:
        this.durum = new HazirDurumu(this);
    }

    this.durum.giriste();
    this.yayinla();
  }

  ilerlemeAyarla(ilerlemeSaniyesi: number) {
    if (ilerlemeSaniyesi === this.ilerlemeSaniyesi) return;
    this.ilerlemeSaniyesi = ilerlemeSaniyesi;
    this.yayinla();
  }

  karistirmayiDegistir() {
    this.karisikCal = !this.karisikCal;
    this.yayinla();
  }

  tekrariDegistir() {
    this.tekrarAcik = !this.tekrarAcik;
    this.yayinla();
  }

  sarkiDegistir(yon: 1 | -1, calmayiKoru = false) {
    this.mevcutSarkiyiHatirla();
    let sonrakiSira = this.siraliSarkiSirasiniGetir(yon);
    if (this.karisikCal && this.kuyruk.length > 1) {
      do {
        sonrakiSira = Math.floor(Math.random() * this.kuyruk.length);
      } while (sonrakiSira === this.sarkiSirasi);
    }

    this.sarkiSirasi = sonrakiSira;
    this.ilerlemeSaniyesi = 0;

    if (calmayiKoru) {
      this.durumaGec('buffering');
    } else {
      this.yayinla();
    }
  }

  sarkiSec(index: number, oynatmaSirasi?: number[]) {
    const secilenSira = ((index % this.kuyruk.length) + this.kuyruk.length) % this.kuyruk.length;
    this.oynatmaSirasiniAyarla(oynatmaSirasi);
    if (secilenSira === this.sarkiSirasi) {
      this.yayinla();
      return;
    }

    this.mevcutSarkiyiHatirla();
    this.sarkiSirasi = secilenSira;
    this.ilerlemeSaniyesi = 0;

    if (this.durum.kip === 'playing' || this.durum.kip === 'buffering') {
      this.durumaGec('buffering');
    } else {
      this.yayinla();
    }
  }

  private siraliSarkiSirasiniGetir(yon: 1 | -1) {
    const siradakiKonum = this.oynatmaSirasi.indexOf(this.sarkiSirasi);
    if (siradakiKonum === -1) {
      return (this.sarkiSirasi + yon + this.kuyruk.length) % this.kuyruk.length;
    }

    const yeniSiraKonumu = (siradakiKonum + yon + this.oynatmaSirasi.length) % this.oynatmaSirasi.length;
    return this.oynatmaSirasi[yeniSiraKonumu];
  }

  private oynatmaSirasiniAyarla(oynatmaSirasi?: number[]) {
    if (!oynatmaSirasi) {
      this.oynatmaSirasi = this.kuyruk.map((_, index) => index);
      return;
    }

    const temizSira = [
      ...new Set(
        oynatmaSirasi
          .map((index) => ((index % this.kuyruk.length) + this.kuyruk.length) % this.kuyruk.length)
          .filter((index) => Number.isInteger(index))
      ),
    ];

    this.oynatmaSirasi = temizSira.length > 0 ? temizSira : this.kuyruk.map((_, index) => index);
  }

  private mevcutSarkiyiHatirla() {
    const sonKayit = this.dinlemeGecmisi[this.dinlemeGecmisi.length - 1];
    if (sonKayit === this.sarkiSirasi) return;
    this.dinlemeGecmisi.push(this.sarkiSirasi);
  }

  private yayinla() {
    const anlikDurum = this.anlikDurumuGetir();
    this.dinleyiciler.forEach((dinleyici) => dinleyici(anlikDurum));
  }

  play() {
    this.oynat();
  }

  pause() {
    this.duraklat();
  }

  togglePlayback() {
    this.oynatmayiDegistir();
  }

  next() {
    this.sonraki();
  }

  previous() {
    this.onceki();
  }

  setProgress(ilerlemeSaniyesi: number) {
    this.ilerlemeAyarla(ilerlemeSaniyesi);
  }

  toggleShuffle() {
    this.karistirmayiDegistir();
  }

  toggleRepeat() {
    this.tekrariDegistir();
  }

  moveTrack(yon: 1 | -1, calmayiKoru = false) {
    this.sarkiDegistir(yon, calmayiKoru);
  }

  selectTrack(index: number, oynatmaSirasi?: number[]) {
    this.sarkiSec(index, oynatmaSirasi);
  }

  restorePreviousTrack(calmayiKoru = false) {
    this.oncekiSarkiyiGeriYukle(calmayiKoru);
  }
}

export { MuzikOynaticiMakinesi as MusicPlayerMachine };
