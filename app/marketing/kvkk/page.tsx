import type { Metadata } from 'next'
import { MarketingShell } from '@/components/marketing/MarketingShell'
import { COMPANY } from '@/components/marketing/company'

export const metadata: Metadata = { title: 'KVKK Aydınlatma Metni' }

export default function KvkkPage() {
  return (
    <MarketingShell>
      <article className="prose prose-slate mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1>KVKK Aydınlatma Metni</h1>
        <p className="text-sm text-slate-500">Son güncelleme: {COMPANY.updatedAt}</p>

        <p>
          Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) madde 10 uyarınca,
          {' '}{COMPANY.brand} web sitesini ziyaret eden, deneme hesabı açan, abone olan veya bizimle iletişime
          geçen kişilere kişisel verilerinin nasıl işlendiğini açıklar.
        </p>

        <h2>1. Veri sorumlusu</h2>
        <p>
          {COMPANY.legalName}
          <br />
          {COMPANY.address}
          <br />
          Telefon: {COMPANY.phone} · E-posta: <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
        </p>

        <h2>2. İşlenen kişisel veriler</h2>
        <ul>
          <li><strong>Kimlik ve iletişim:</strong> ad soyad, e-posta, telefon, işletme adı.</li>
          <li><strong>Müşteri işlem:</strong> seçilen paket, abonelik ve fatura kayıtları, destek talepleri.</li>
          <li><strong>Finans:</strong> fatura için vergi dairesi ve numarası, ödeme tutarı ve tarihi. Kart bilgileri bize ulaşmaz; ödemeyi PayTR işler.</li>
          <li><strong>İşlem güvenliği:</strong> giriş kayıtları, IP adresi, tarayıcı bilgisi, iki adımlı doğrulama kayıtları.</li>
          <li><strong>Pazarlama:</strong> yalnızca açık rızanız varsa kampanya ve duyuru iletişimi.</li>
        </ul>

        <h2>3. İşleme amaçları</h2>
        <ul>
          <li>Hesabınızı açmak, {COMPANY.trialDays} günlük denemeyi ve aboneliği yürütmek.</li>
          <li>Ödemeyi almak, fatura düzenlemek ve muhasebe yükümlülüklerini yerine getirmek.</li>
          <li>Kurulum, destek ve teknik bildirimleri iletmek.</li>
          <li>Hizmetin güvenliğini sağlamak, kötüye kullanımı önlemek.</li>
          <li>Yasal talepleri ve resmi kurum isteklerini karşılamak.</li>
        </ul>

        <h2>4. Hukuki sebepler</h2>
        <p>
          Verileriniz KVKK madde 5/2 kapsamında; sözleşmenin kurulması ve ifası (c), hukuki yükümlülüğün
          yerine getirilmesi (ç), bir hakkın tesisi ve korunması (e) ve meşru menfaatimiz (f) sebeplerine
          dayanılarak işlenir. Pazarlama iletişimi yalnızca açık rızanıza (madde 5/1) dayanır ve rızanızı
          her zaman geri alabilirsiniz.
        </p>

        <h2>5. Aktarım</h2>
        <p>Verileriniz yalnızca hizmet için gerekli ölçüde şu taraflarla paylaşılır:</p>
        <ul>
          <li>Ödeme kuruluşu PayTR (ödeme işlemi için).</li>
          <li>Barındırma, e-posta ve SMS hizmeti aldığımız tedarikçiler.</li>
          <li>Mali müşavirimiz ve yetkili kamu kurumları (yasal yükümlülük için).</li>
          <li>&quot;Google ile giriş&quot; seçeneğini kullanırsanız Google (kimlik doğrulama için).</li>
        </ul>
        <p>
          Yurt dışında bulunan bir hizmet sağlayıcıya aktarım gerekirse bu, KVKK madde 9&apos;daki şartlara
          uygun olarak yapılır.
        </p>

        <h2>6. Mağazanızın müşterilerine ait veriler</h2>
        <p>
          {COMPANY.brand} üzerinde mağaza açan işletme, kendi müşterilerinin (sipariş veren alıcıların)
          verileri için veri sorumlusudur. {COMPANY.brand} bu verileri yalnızca işletme adına, hizmeti sunmak
          için işleyen <strong>veri işleyen</strong> konumundadır. Alıcılar haklarını öncelikle ilgili mağazaya
          iletmelidir.
        </p>

        <h2>7. Saklama süresi</h2>
        <p>
          Veriler abonelik süresince ve ilgili mevzuatın öngördüğü süreler boyunca (örneğin ticari defter
          ve belgeler için 10 yıl) saklanır; süre dolunca silinir, yok edilir veya anonim hâle getirilir.
        </p>

        <h2>8. Haklarınız</h2>
        <p>KVKK madde 11 uyarınca şu haklara sahipsiniz:</p>
        <ul>
          <li>Verilerinizin işlenip işlenmediğini öğrenme ve bilgi talep etme,</li>
          <li>İşleme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme,</li>
          <li>Verilerin aktarıldığı üçüncü kişileri bilme,</li>
          <li>Eksik veya yanlış işlenmiş verilerin düzeltilmesini, silinmesini veya yok edilmesini isteme,</li>
          <li>Bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme,</li>
          <li>Otomatik sistemlerle analiz sonucu aleyhinize bir sonuca itiraz etme,</li>
          <li>Kanuna aykırı işleme nedeniyle uğradığınız zararın giderilmesini talep etme.</li>
        </ul>

        <h2>9. Başvuru</h2>
        <p>
          Taleplerinizi <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> adresine kayıtlı e-postanızdan
          veya yukarıdaki adrese yazılı olarak iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz
          sonuçlandırılır.
        </p>
      </article>
    </MarketingShell>
  )
}
