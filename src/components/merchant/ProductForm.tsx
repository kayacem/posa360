'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

type Category = { id: string; name: string }
type Brand = { id: string; name: string }

export function ProductForm({
  categories,
  brands,
}: {
  categories: Category[]
  brands: Brand[]
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    sku: '',
    barcode: '',
    description: '',
    price: '',
    costPrice: '',
    stock: '',
    unit: 'adet',
    vatRate: '0.20',
    minStock: '0',
    reorderPoint: '0',
    categoryId: categories[0]?.id || '',
    brandId: brands[0]?.id || '',
    isActive: true,
  })

  function generateSlug(name: string) {
    return name
      .toLowerCase()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  }

  function handleNameChange(name: string) {
    setFormData((prev) => ({
      ...prev,
      name,
      slug: generateSlug(name),
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/products/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price),
          stock: parseInt(formData.stock),
          vatRate: parseFloat(formData.vatRate),
          minStock: parseInt(formData.minStock || '0'),
          reorderPoint: parseInt(formData.reorderPoint || '0'),
          costPrice: formData.costPrice ? parseFloat(formData.costPrice) : 0,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Ürün oluşturulamadı')
      }

      router.push('/admin/products')
      router.refresh()
    } catch (err: any) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>Ürün Bilgileri</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Ürün Adı *</label>
            <Input
              required
              value={formData.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Örn: Samsung Galaxy S24"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Slug (URL)</label>
            <Input
              required
              value={formData.slug}
              onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
              placeholder="samsung-galaxy-s24"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">SKU *</label>
            <Input
              required
              value={formData.sku}
              onChange={(e) => setFormData((prev) => ({ ...prev, sku: e.target.value }))}
              placeholder="SGS24-BLK-128"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Barkod</label>
            <Input
              value={formData.barcode}
              onChange={(e) => setFormData((prev) => ({ ...prev, barcode: e.target.value }))}
              placeholder="EAN-13 veya iç kod"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Açıklama</label>
            <textarea
              className="w-full border rounded-md p-2 min-h-[100px]"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Ürün açıklaması..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Fiyat (₺) *</label>
              <Input
                required
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="999.99"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Açılış stoğu</label>
              <Input
                required
                type="number"
                min="0"
                value={formData.stock}
                onChange={(e) => setFormData((prev) => ({ ...prev, stock: e.target.value }))}
                placeholder="100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Alış fiyatı</label>
              <Input
                type="number"
                step="0.01"
                value={formData.costPrice}
                onChange={(e) => setFormData((prev) => ({ ...prev, costPrice: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Birim</label>
              <Input value={formData.unit} onChange={(e) => setFormData((prev) => ({ ...prev, unit: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">KDV</label>
              <select
                className="w-full border rounded-md p-2"
                value={formData.vatRate}
                onChange={(e) => setFormData((prev) => ({ ...prev, vatRate: e.target.value }))}
              >
                <option value="0.01">%1</option>
                <option value="0.10">%10</option>
                <option value="0.20">%20</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Min / ROP</label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  value={formData.minStock}
                  onChange={(e) => setFormData((prev) => ({ ...prev, minStock: e.target.value }))}
                />
                <Input
                  type="number"
                  value={formData.reorderPoint}
                  onChange={(e) => setFormData((prev) => ({ ...prev, reorderPoint: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Kategori *</label>
              <select
                required
                className="w-full border rounded-md p-2"
                value={formData.categoryId}
                onChange={(e) => setFormData((prev) => ({ ...prev, categoryId: e.target.value }))}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Marka</label>
              <select
                className="w-full border rounded-md p-2"
                value={formData.brandId}
                onChange={(e) => setFormData((prev) => ({ ...prev, brandId: e.target.value }))}
              >
                <option value="">Marka yok</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
              className="rounded"
            />
            <label htmlFor="isActive" className="text-sm">Aktif (vitirinde göster)</label>
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-800 rounded-lg text-sm">{error}</div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              İptal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
