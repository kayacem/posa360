import type { Metadata } from 'next'
import Link from 'next/link'
import { MarketingShell } from '@/components/marketing/MarketingShell'
import { COMPANY } from '@/components/marketing/company'

export const metadata: Metadata = { title: 'Gizlilik ve Çerez Politikası' }

export default function GizlilikPage() {
  return (
    <MarketingShell>
      <article className="prose prose-slate mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1>Gizlilik ve Çerez Politikası</h1>
        <p className="text-sm text-slate-500">Son güncelleme: {COMPANY.updatedAt}</p>

        <p>
          Bu politika, {COMPANY.brand} web sitesi ve paneli kullanılırken hangi bilgilerin toplandığını,
          nasıl korunduğunu ve çerezlerin nasıl kullanıldığını açıklar. Kişisel verilerin işlenmesine dair
          ayrıntılar ve haklarınız için <Link href="/kvkk">KVKK Aydınlatma Metni</Link>&apos;ne bakın.
        </p>

        <h2>Topladığımız bilgiler</h2>
        <ul>
          <li>Kayıt ve iletişim formlarına yazdığınız bilgiler (ad, e-posta, telefon, işletme adı).</li>
          <li>Panelde oluşturduğunuz içerik: ürünler, siparişler, müşteri kayıtları, ayarlar.</li>
          <li>Teknik bilgiler: IP adresi, tarayıcı türü, giriş zamanı ve hata kayıtları.</li>
        </ul>

        <h2>Ödeme bilgileri</h2>
        <p>
          Abonelik ödemeleri PayTR altyapısıyla alınır. Kart numarası ve güvenlik kodu {COMPANY.brand}
          sunucularına ulaşmaz ve saklanmaz; yalnızca ödeme sonucu, tutar ve tarih kaydı tutulur.
        </p>

        <h2>Güvenlik</h2>
        <ul>
          <li>Tüm bağlantılar HTTPS ile şifrelenir.</li>
          <li>Şifreler geri döndürülemez biçimde (hash) saklanır; yöneticiler için iki adımlı doğrulama vardır.</li>
          <li>Her işletmenin verisi kendi hesabına bağlıdır, başka işletmeler göremez.</li>
          <li>Veriler düzenli olarak yedeklenir.</li>
        </ul>

        <h2>Çerezler</h2>
        <p>
          Çerez, tarayıcınıza kaydedilen küçük bir metin dosyasıdır. {COMPANY.brand} pazarlama sitesi ve
          paneli yalnızca hizmetin çalışması için zorunlu çerezleri kullanır:
        </p>
        <ul>
          <li><strong>Oturum çerezleri:</strong> giriş yaptığınızı hatırlar ve oturumunuzu korur.</li>
          <li><strong>Güvenlik çerezleri:</strong> sahte istekleri (CSRF) engeller.</li>
          <li><strong>Tercih çerezleri:</strong> sepet ve seçtiğiniz paket gibi ayarları saklar.</li>
        </ul>
        <p>
          Zorunlu çerezler hizmetin sunulması için gereklidir ve açık rıza gerektirmez. Tarayıcı
          ayarlarından çerezleri silebilir veya engelleyebilirsiniz; bu durumda panele giriş yapılamayabilir.
        </p>
        <p>
          Mağaza sahipleri kendi vitrinlerine Meta Pixel veya Google Analytics gibi ölçüm araçları
          ekleyebilir. Bu araçlar için gerekli bilgilendirme ve rıza, ilgili mağazanın sorumluluğundadır.
        </p>

        <h2>Hesabın kapatılması</h2>
        <p>
          Aboneliğinizi bitirdiğinizde verilerinizi dışa aktarmanız için hesabınız bir süre okunabilir
          kalır. Silme talebinizi <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> adresine
          iletebilirsiniz; yasal saklama yükümlülüğü olan kayıtlar dışında verileriniz silinir.
        </p>

        <h2>İletişim</h2>
        <p>
          {COMPANY.legalName}
          <br />
          {COMPANY.address}
          <br />
          {COMPANY.phone} · <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
        </p>
      </article>
    </MarketingShell>
  )
}
