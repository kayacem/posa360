// Shipping provider abstractions for Turkish carriers

export interface ShippingProvider {
  initialize(credentials: any): void
  createShipment(params: ShipmentParams): Promise<ShipmentResponse>
  getTracking(trackingNumber: string): Promise<TrackingResponse>
  cancelShipment(trackingNumber: string): Promise<CancelResponse>
}

export interface ShipmentParams {
  orderId: string
  recipientName: string
  recipientPhone: string
  address: {
    addressLine1: string
    addressLine2?: string
    il: string
    ilce: string
    postalCode: string
  }
  weight?: number // kg
  desi?: number
  items: Array<{
    name: string
    quantity: number
  }>
}

export interface ShipmentResponse {
  success: boolean
  trackingNumber?: string
  labelUrl?: string
  errorMessage?: string
}

export interface TrackingResponse {
  success: boolean
  status?: 'preparing' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'failed'
  statusText?: string
  history?: Array<{
    date: string
    status: string
    location?: string
  }>
  errorMessage?: string
}

export interface CancelResponse {
  success: boolean
  errorMessage?: string
}

// Mock Shipping Provider
export class MockShippingProvider implements ShippingProvider {
  private providerName: string

  constructor(providerName: string = 'Mock Kargo') {
    this.providerName = providerName
  }

  initialize(credentials: any): void {
    // Mock initialization
  }

  async createShipment(params: ShipmentParams): Promise<ShipmentResponse> {
    await new Promise(resolve => setTimeout(resolve, 500))
    
    const trackingNumber = `${this.providerName.substring(0, 3).toUpperCase()}${Date.now()}${Math.floor(Math.random() * 1000)}`
    
    return {
      success: true,
      trackingNumber,
      labelUrl: `/api/mock/shipping-label/${trackingNumber}`,
    }
  }

  async getTracking(trackingNumber: string): Promise<TrackingResponse> {
    await new Promise(resolve => setTimeout(resolve, 300))
    
    // Mock tracking data
    const mockHistory = [
      { date: new Date(Date.now() - 3600000 * 24).toISOString(), status: 'Kargo alındı', location: 'İstanbul Şube' },
      { date: new Date(Date.now() - 3600000 * 12).toISOString(), status: 'Transfer merkezinde', location: 'Ankara Transfer' },
      { date: new Date().toISOString(), status: 'Dağıtımda', location: 'Bursa Şube' },
    ]
    
    return {
      success: true,
      status: 'in_transit',
      statusText: 'Kargo dağıtım merkezinde',
      history: mockHistory,
    }
  }

  async cancelShipment(trackingNumber: string): Promise<CancelResponse> {
    await new Promise(resolve => setTimeout(resolve, 300))
    
    return {
      success: true,
    }
  }
}

// Yurtiçi Kargo Provider
export class YurticiProvider implements ShippingProvider {
  private username: string = ''
  private password: string = ''

  initialize(credentials: { username: string; password: string }): void {
    this.username = credentials.username
    this.password = credentials.password
  }

  async createShipment(params: ShipmentParams): Promise<ShipmentResponse> {
    // TODO: Yurtiçi API entegrasyonu
    return new MockShippingProvider('Yurtiçi').createShipment(params)
  }

  async getTracking(trackingNumber: string): Promise<TrackingResponse> {
    // TODO: Yurtiçi tracking API
    return new MockShippingProvider('Yurtiçi').getTracking(trackingNumber)
  }

  async cancelShipment(trackingNumber: string): Promise<CancelResponse> {
    return new MockShippingProvider('Yurtiçi').cancelShipment(trackingNumber)
  }
}

// Aras Kargo Provider
export class ArasProvider implements ShippingProvider {
  private customerId: string = ''
  private apiKey: string = ''

  initialize(credentials: { customerId: string; apiKey: string }): void {
    this.customerId = credentials.customerId
    this.apiKey = credentials.apiKey
  }

  async createShipment(params: ShipmentParams): Promise<ShipmentResponse> {
    // TODO: Aras API
    return new MockShippingProvider('Aras').createShipment(params)
  }

  async getTracking(trackingNumber: string): Promise<TrackingResponse> {
    return new MockShippingProvider('Aras').getTracking(trackingNumber)
  }

  async cancelShipment(trackingNumber: string): Promise<CancelResponse> {
    return new MockShippingProvider('Aras').cancelShipment(trackingNumber)
  }
}

// MNG Kargo Provider
export class MNGProvider implements ShippingProvider {
  private username: string = ''
  private password: string = ''

  initialize(credentials: { username: string; password: string }): void {
    this.username = credentials.username
    this.password = credentials.password
  }

  async createShipment(params: ShipmentParams): Promise<ShipmentResponse> {
    // TODO: MNG API
    return new MockShippingProvider('MNG').createShipment(params)
  }

  async getTracking(trackingNumber: string): Promise<TrackingResponse> {
    return new MockShippingProvider('MNG').getTracking(trackingNumber)
  }

  async cancelShipment(trackingNumber: string): Promise<CancelResponse> {
    return new MockShippingProvider('MNG').cancelShipment(trackingNumber)
  }
}

class CredentialCarrier implements ShippingProvider {
  constructor(
    private name: string,
    private endpoint?: string
  ) {}
  private creds: Record<string, string> = {}

  initialize(credentials: Record<string, string>): void {
    this.creds = credentials || {}
  }

  async createShipment(params: ShipmentParams): Promise<ShipmentResponse> {
    if (this.endpoint && this.creds.apiKey) {
      try {
        const res = await fetch(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.creds.apiKey}` },
          body: JSON.stringify({
            recipient: params.recipientName,
            phone: params.recipientPhone,
            address: params.address,
            items: params.items,
            orderId: params.orderId,
          }),
        })
        const json = (await res.json()) as { trackingNumber?: string; labelUrl?: string; error?: string }
        if (json.trackingNumber) {
          return { success: true, trackingNumber: json.trackingNumber, labelUrl: json.labelUrl }
        }
      } catch (err) {
        console.error(this.name, err)
      }
    }
    return new MockShippingProvider(this.name).createShipment(params)
  }

  async getTracking(trackingNumber: string): Promise<TrackingResponse> {
    return new MockShippingProvider(this.name).getTracking(trackingNumber)
  }

  async cancelShipment(trackingNumber: string): Promise<CancelResponse> {
    return new MockShippingProvider(this.name).cancelShipment(trackingNumber)
  }
}

export function getShippingProvider(
  providerName: string,
  credentials: any = {}
): ShippingProvider {
  let provider: ShippingProvider
  const key = (providerName || 'mock').toLowerCase()

  switch (key) {
    case 'yurtici':
      provider = new YurticiProvider()
      break
    case 'aras':
      provider = new ArasProvider()
      break
    case 'mng':
      provider = new MNGProvider()
      break
    case 'surat':
      provider = new CredentialCarrier('Sürat', 'https://eintegration.suratkargo.com.tr/api/shipment')
      break
    case 'ptt':
      provider = new CredentialCarrier('PTT', 'https://pttws.ptt.gov.tr/PttKargo/api/shipment')
      break
    case 'geliver':
      provider = new CredentialCarrier('Geliver', 'https://api.geliver.io/v1/shipments')
      break
    case 'sendeo':
      provider = new CredentialCarrier('Sendeo', 'https://api.sendeo.com.tr/v1/shipments')
      break
    case 'mock':
    default:
      provider = new MockShippingProvider(key === 'mock' ? 'Mock Kargo' : providerName)
      break
  }

  provider.initialize(credentials)
  return provider
}

export const CARRIERS = [
  { id: 'yurtici', name: 'Yurtiçi Kargo' },
  { id: 'aras', name: 'Aras Kargo' },
  { id: 'mng', name: 'MNG Kargo' },
  { id: 'surat', name: 'Sürat Kargo' },
  { id: 'ptt', name: 'PTT Kargo' },
  { id: 'geliver', name: 'Geliver' },
  { id: 'sendeo', name: 'Sendeo' },
] as const
