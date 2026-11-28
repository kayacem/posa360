export type SellerInfo = {
  name: string
  companyName?: string | null
  address?: string | null
  taxNumber?: string | null
  mersisNumber?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
}

export function sellerLines(seller: SellerInfo) {
  const title = seller.companyName || seller.name
  return [
    `Unvan: ${title}`,
    seller.address ? `Adres: ${seller.address}` : null,
    seller.taxNumber ? `Vergi no: ${seller.taxNumber}` : null,
    seller.mersisNumber ? `MERSİS: ${seller.mersisNumber}` : null,
    seller.contactEmail ? `E-posta: ${seller.contactEmail}` : null,
    seller.contactPhone ? `Telefon: ${seller.contactPhone}` : null,
  ].filter(Boolean) as string[]
}

export function mesafeliSatis(seller: SellerInfo) {
  const title = seller.companyName || seller.name
  return `MESAFELİ SATIŞ SÖZLEŞMESİ

Satıcı: ${title}
${sellerLines(seller).join('\n')}

1. Konu
İşbu sözleşme, alıcının satıcıya ait internet sitesi üzerinden elektronik ortamda sipariş verdiği mal/hizmetin satışı ve teslimine ilişkindir.

2. Cayma hakkı
Alıcı, teslimattan itibaren 14 gün içinde herhangi bir gerekçe göstermeksizin ve cezai şart ödemeksizin sözleşmeden cayma hakkına sahiptir. Cayma bildirimi yazılı veya kalıcı veri saklayıcısı ile satıcıya iletilir.

3. İade
Cayma halinde mal, teslim alındığı tarihten itibaren 14 gün içinde satıcıya iade edilir. Kullanılmış, hijyen bandı bozulmuş veya kişiye özel ürünlerde cayma hakkı kullanılamaz.

4. Teslimat
Teslimat, siparişte belirtilen adrese kargo ile yapılır. Mücbir sebep halinde satıcı makul sürede alıcıyı bilgilendirir.

5. Ödeme
Kart ödemeleri 3D Secure ile tahsil edilir. Kart verisi satıcı sunucusunda saklanmaz. Havale/EFT ve kapıda ödeme seçenekleri sipariş anında belirtilir.

6. Uyuşmazlık
6502 sayılı Kanun ve Mesafeli Sözleşmeler Yönetmeliği uygulanır. Tüketici hakem heyetleri ve tüketici mahkemeleri yetkilidir.`
}

export function onBilgilendirme(seller: SellerInfo) {
  const title = seller.companyName || seller.name
  return `ÖN BİLGİLENDİRME FORMU

Satıcı: ${title}
${sellerLines(seller).join('\n')}

Mal/hizmetin temel nitelikleri ürün detay sayfasında yer alır. Satış fiyatı KDV dahildir. Kargo ücreti checkout adımında hesaplanır. Teslimat süresi kargo seçimine göre 1-7 iş günüdür.

Cayma hakkı 14 gündür. İade kargo ücreti, ayıplı üründe satıcıya aittir.

Ödeme: kredi/banka kartı (3D Secure, taksit satıcının sanal POS sözleşmesine bağlıdır), havale/EFT, kapıda ödeme.

Şikayet ve talepler için ${seller.contactEmail || 'mağaza iletişim e-postası'} kullanılır.`
}

export function kvkkMetni(seller: SellerInfo) {
  const title = seller.companyName || seller.name
  return `KVKK AYDINLATMA METNİ

Veri sorumlusu: ${title}
${sellerLines(seller).join('\n')}

Toplanan veriler: ad, soyad, e-posta, telefon, teslimat adresi, sipariş ve ödeme durumu (kart numarası saklanmaz).

Amaç: siparişin kurulması, teslimat, faturalama, yasal yükümlülük, müşteri hizmetleri.

Hukuki sebep: 6698 sayılı KVKK m.5/2 (sözleşmenin kurulması, hukuki yükümlülük, meşru menfaat) ve açık rıza (pazarlama iletişimi).

Aktarım: kargo firmaları, ödeme kuruluşları (iyzico/PayTR/Param), e-fatura entegratörü, yasal merciler.

Haklarınız: KVKK m.11 kapsamındaki başvuru hakları ${seller.contactEmail || 'iletişim e-postası'} adresine yazılarak kullanılır.`
}

export function cerezPolitikasi() {
  return `ÇEREZ POLİTİKASI

Zorunlu çerezler sepet, oturum ve güvenlik için kullanılır. Analitik (GA4) ve reklam (Meta Pixel) çerezleri yalnızca açık rıza ile çalışır. Tarayıcı ayarlarından çerezleri silebilirsiniz.`
}

export function iadePolitikasi(seller: SellerInfo) {
  return `İADE VE DEĞİŞİM POLİTİKASI

14 gün cayma hakkı: teslimattan itibaren. Ürün kullanılmamış, etiketli ve orijinal ambalajında olmalıdır. Ayıplı ürünlerde kargo satıcıya aittir.

İade talebi hesap > siparişler veya /track sayfasından açılır. Onay sonrası iade kargo kodu iletilir, ödeme iadesi 14 gün içinde ödeme kuruluşu üzerinden yapılır.

Satıcı: ${(seller.companyName || seller.name)}`
}
