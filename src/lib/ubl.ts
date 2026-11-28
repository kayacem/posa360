import { createHash, randomUUID } from 'crypto'

export function ublInvoice(input: {
  ettn: string
  number: string
  date: Date
  kind: string
  seller: { name: string; vkn: string; address: string }
  buyer: { name: string; vkn: string; address: string }
  lines: Array<{ description: string; qty: number; price: number; vatRate: number; amount: number }>
  subtotal: number
  vatAmount: number
  withholding: number
  total: number
  currency: string
  profile?: string
}) {
  const profile = input.profile || (input.kind === 'SALE' ? 'EARSIVFATURA' : 'TICARIFATURA')
  const lineXml = input.lines
    .map(
      (l, i) => `<cac:InvoiceLine>
      <cbc:ID>${i + 1}</cbc:ID>
      <cbc:InvoicedQuantity unitCode="C62">${l.qty}</cbc:InvoicedQuantity>
      <cbc:LineExtensionAmount currencyID="${input.currency}">${l.amount.toFixed(2)}</cbc:LineExtensionAmount>
      <cac:Item><cbc:Name>${escapeXml(l.description)}</cbc:Name></cac:Item>
      <cac:Price><cbc:PriceAmount currencyID="${input.currency}">${l.price.toFixed(2)}</cbc:PriceAmount></cac:Price>
      <cac:TaxTotal><cbc:TaxAmount currencyID="${input.currency}">${(l.amount * l.vatRate).toFixed(2)}</cbc:TaxAmount></cac:TaxTotal>
    </cac:InvoiceLine>`
    )
    .join('')
  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>TR1.2</cbc:CustomizationID>
  <cbc:ProfileID>${profile}</cbc:ProfileID>
  <cbc:ID>${escapeXml(input.number)}</cbc:ID>
  <cbc:CopyIndicator>false</cbc:CopyIndicator>
  <cbc:UUID>${input.ettn}</cbc:UUID>
  <cbc:IssueDate>${input.date.toISOString().slice(0, 10)}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>${input.kind.includes('RETURN') ? 'IADE' : 'SATIS'}</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>${input.currency}</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cac:PartyName><cbc:Name>${escapeXml(input.seller.name)}</cbc:Name></cac:PartyName>
    <cac:PartyTaxScheme><cbc:CompanyID>${escapeXml(input.seller.vkn)}</cbc:CompanyID></cac:PartyTaxScheme>
    <cac:PostalAddress><cbc:StreetName>${escapeXml(input.seller.address)}</cbc:StreetName></cac:PostalAddress>
  </cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cac:PartyName><cbc:Name>${escapeXml(input.buyer.name)}</cbc:Name></cac:PartyName>
    <cac:PartyTaxScheme><cbc:CompanyID>${escapeXml(input.buyer.vkn || input.buyer.name)}</cbc:CompanyID></cac:PartyTaxScheme>
    <cac:PostalAddress><cbc:StreetName>${escapeXml(input.buyer.address)}</cbc:StreetName></cac:PostalAddress>
  </cac:Party></cac:AccountingCustomerParty>
  <cac:TaxTotal><cbc:TaxAmount currencyID="${input.currency}">${input.vatAmount.toFixed(2)}</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${input.currency}">${input.subtotal.toFixed(2)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${input.currency}">${input.subtotal.toFixed(2)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${input.currency}">${input.total.toFixed(2)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="${input.currency}">${(input.total - input.withholding).toFixed(2)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  ${lineXml}
</Invoice>`
}

export function newEttn() {
  return randomUUID()
}

export function beratHash(xml: string) {
  return createHash('sha256').update(xml).digest('hex')
}

export function xbrlGl(opts: { firm: string; year: number; month: number; kind: string; rows: Array<{ date: string; no: string; code: string; debit: number; credit: number; desc: string }> }) {
  const entries = opts.rows
    .map(
      (r) => `<gl-cor:entryHeader>
      <gl-cor:enteredDate>${r.date}</gl-cor:enteredDate>
      <gl-cor:entryNumber>${r.no}</gl-cor:entryNumber>
      <gl-cor:entryComment>${escapeXml(r.desc)}</gl-cor:entryComment>
      <gl-cor:account><gl-cor:accountMainID>${r.code}</gl-cor:accountMainID></gl-cor:account>
      <gl-cor:amount debitCreditCode="${r.debit ? 'D' : 'C'}">${(r.debit || r.credit).toFixed(2)}</gl-cor:amount>
    </gl-cor:entryHeader>`
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<xbrli:xbrl xmlns:xbrli="http://www.xbrl.org/2003/instance" xmlns:gl-cor="http://www.xbrl.org/int/gl/cor/2006-10-25">
  <gl-cor:accountingEntries>
    <gl-cor:documentInfo>
      <gl-cor:entriesType>${opts.kind}</gl-cor:entriesType>
      <gl-cor:uniqueID>${opts.firm}-${opts.year}-${opts.month}</gl-cor:uniqueID>
      <gl-cor:language>tr</gl-cor:language>
      <gl-cor:creationDate>${new Date().toISOString().slice(0, 10)}</gl-cor:creationDate>
    </gl-cor:documentInfo>
    ${entries}
  </gl-cor:accountingEntries>
</xbrli:xbrl>`
}

function escapeXml(s: string) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
