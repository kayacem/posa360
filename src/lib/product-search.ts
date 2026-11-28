import { searchHaystack } from '@/lib/turkish'

export function productSearchText(input: {
  name: string
  sku?: string | null
  barcode?: string | null
  shortDesc?: string | null
  description?: string | null
  attributes?: string | null
}) {
  return searchHaystack(
    input.name,
    input.sku,
    input.barcode,
    input.shortDesc,
    input.description,
    input.attributes
  )
}
