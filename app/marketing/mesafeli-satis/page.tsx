import type { Metadata } from 'next'
import Link from 'next/link'
import { MarketingShell } from '@/components/marketing/MarketingShell'
import { COMPANY } from '@/components/marketing/company'

export const metadata: Metadata = { title: 'Mesafeli Hizmet Sözleşmesi' }

export default function MesafeliSatisPage() {
  return (
    <MarketingShell>
      <article className="prose prose-slate mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1>Mesafeli Hizmet Sözleşmesi</h1>
        <p className="text-sm text-slate-500">Son güncelleme: {COMPANY.updatedAt}</p>

        <h2>1. Taraflar</h2>
        <p>
          <strong>Hizmet sağlayıcı:</strong> {COMPANY.legalName} (&quot;{COMPANY.brand}&quot;), {COMPANY.address},
          {' '}{COMPANY.phone}, <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
        </p>
        <p>
          <strong>Abone:</strong> {COMPANY.brand} üzerinde hesap açan ve abonelik ödemesi yapan gerçek veya
          tüzel kişi. Abonenin bilgileri kayıt ve ödeme sırasında verdiği bilgilerdir.
        </p>

        <h2>2. Konu</h2>
        <p>
          Bu sözleşme, abonenin {COMPANY.brand} bulut yazılımlarını (e-ticaret, adisyon, QR menü, randevu,
          konaklama, iş yönetimi ve ajans panelleri) internet üzerinden kullanmasına ilişkin hak ve
          yükümlülükleri düzenler. Fiziksel ürün teslimi yoktur; hizmet panele erişim açılarak dijital olarak
          sunulur.
        </p>

        <h2>3. Paketler ve kapsam</h2>
        <p>
          Her paket, tüm {COMPANY.brand} ürünlerine erişim verir. Paketler arasındaki fark ürün, personel ve
          kullanım limitleridir. Güncel paketler, limitler ve fiyatlar <Link href="/paketler">Paketler</Link>
          {' '}sayfasında Türk Lirası olarak gösterilir. Ödeme anında görülen tutar sözleşme bedelidir.
        </p>

        <h2>4. Ücretsiz deneme</h2>
        <p>
          Yeni hesaplar {COMPANY.trialDays} gün ücretsiz deneme ile başlar. Deneme için kart bilgisi istenmez
          ve deneme sonunda otomatik ücret alınmaz. Deneme bittiğinde hesap okunur kalır, yeni kayıt
          yapılamaz; abonelik başlatıldığında kaldığınız yerden devam edersiniz.
        </p>

        <h2>5. Ödeme ve yenileme</h2>
        <ul>
          <li>Ödemeler kredi veya banka kartıyla PayTR altyapısı üzerinden alınır. Kart bilgileri {COMPANY.brand} tarafından saklanmaz.</li>
          <li>Aylık abonelik 30 gün, yıllık abonelik 365 gün geçerlidir ve ödeme onayıyla başlar.</li>
          <li>Dönem sonunda abonelik, abone tarafından yenilendiğinde devam eder. Fiyat değişiklikleri yürürlükteki dönemi etkilemez ve en az 30 gün önce e-posta ile bildirilir.</li>
          <li>Her ödeme için yasal mevzuata uygun fatura düzenlenir.</li>
        </ul>

        <h2>6. Tarafların yükümlülükleri</h2>
        <ul>
          <li>{COMPANY.brand}, hizmeti makul özenle ve kesintisiz sunmak için gerekli önlemleri alır. Planlı bakım mümkün olduğunca önceden duyurulur.</li>
          <li>Abone, kayıt bilgilerinin doğru olmasından, hesap şifresinin korunmasından ve panele yüklediği içeriğin yasalara uygunluğundan sorumludur.</li>
          <li>Abone, mağazası üzerinden yaptığı satışlarda kendi müşterilerine karşı satıcı sıfatıyla sorumludur; kendi mesafeli satış sözleşmesini, KVKK metnini ve iade koşullarını yayımlamakla yükümlüdür.</li>
          <li>Hizmet yasa dışı amaçlarla, başkalarının haklarını ihlal edecek şekilde veya sistemin güvenliğini tehdit edecek biçimde kullanılamaz; bu durumda {COMPANY.brand} hesabı askıya alabilir.</li>
        </ul>

        <h2>7. Cayma hakkı ve iade</h2>
        <p>
          Abone tüketici ise, Mesafeli Sözleşmeler Yönetmeliği madde 15 uyarınca elektronik ortamda anında
          ifa edilen hizmetlerde cayma hakkı kullanılamaz. Buna rağmen {COMPANY.brand} şu iade koşullarını
          uygular:
        </p>
        <ul>
          <li>Ödemeden itibaren 14 gün içinde hizmet fiilen kullanılmadıysa veya teknik olarak hiç erişilemediyse ücretin tamamı iade edilir.</li>
          <li>Mükerrer veya hatalı çekimler kanıtlandığında iade edilir.</li>
          <li>Bu durumlar dışında başlamış dönem için iade yapılmaz; iptal sonrası yeni dönem ücreti alınmaz.</li>
          <li>Onaylanan iadeler ödemenin yapıldığı karta PayTR üzerinden yapılır; bankaya yansıması 1-10 iş günü sürebilir.</li>
        </ul>

        <h2>8. İptal ve verilerin teslimi</h2>
        <p>
          Abone aboneliğini istediği zaman e-posta veya telefonla iptal edebilir; erişim ödenmiş dönemin
          sonuna kadar sürer. İptalden sonra abone verilerini dışa aktarabilir. Saklama ve silme koşulları
          {' '}<Link href="/kvkk">KVKK Aydınlatma Metni</Link>&apos;nde açıklanmıştır.
        </p>

        <h2>9. Sorumluluğun sınırı</h2>
        <p>
          {COMPANY.brand}, mücbir sebepler, üçüncü taraf hizmetlerindeki (ödeme kuruluşu, kargo, pazaryeri,
          internet servis sağlayıcısı) kesintiler ve abonenin hatalı kullanımından doğan zararlardan sorumlu
          değildir. Her durumda sorumluluk, zarara yol açan olaydan önceki son 12 ayda ödenen abonelik
          bedeliyle sınırlıdır. Bu sınır, tüketici olan abonelerin kanundan doğan haklarını kısıtlamaz.
        </p>

        <h2>10. Uyuşmazlıklar</h2>
        <p>
          Tüketici aboneler, Ticaret Bakanlığınca ilan edilen parasal sınırlar içinde ikametgâhlarındaki
          veya işlemi yaptıkları yerdeki Tüketici Hakem Heyeti&apos;ne, bu sınırları aşan durumlarda Tüketici
          Mahkemeleri&apos;ne başvurabilir. Tacir aboneler bakımından Bursa Mahkemeleri ve İcra Daireleri
          yetkilidir.
        </p>

        <h2>11. Yürürlük</h2>
        <p>
          Abone, kayıt veya ödeme sırasında bu sözleşmeyi okuduğunu ve kabul ettiğini onaylar. Sözleşme
          elektronik ortamda kurulur ve abone dilediğinde bu sayfadan görüntüleyebilir.
        </p>
      </article>
    </MarketingShell>
  )
}
