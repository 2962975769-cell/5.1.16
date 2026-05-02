import { apiClient } from '@/utils/apiClient'
import { handleError } from '@/utils/errorHandler'

export class ParkingService {
  static async getParkingLots(params = {}) {
    const { page = 1, perPage = 20, search = '', status = null, lat = null, lng = null, radius = null } = params
    
    const queryParams = {
      page,
      per_page: perPage
    }
    
    if (search) queryParams.search = search
    if (status) queryParams.status = status
    if (lat && lng) {
      queryParams.lat = lat
      queryParams.lng = lng
      if (radius) queryParams.radius = radius
    }
    
    return await apiClient.v1.get('/parking-lots', queryParams)
  }
  
  static async getParkingLot(lotId) {
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.get(`/parking-lots/${lotId}`)
  }
  
  static async getParkingSpots(lotId, params = {}) {
    const { status = null, type = null } = params
    
    const queryParams = {}
    if (status) queryParams.status = status
    if (type) queryParams.type = type
    
    return await apiClient.v1.get(`/parking-lots/${lotId}/spots`, queryParams)
  }
  
  static async enterParking(data) {
    const { parking_lot_id, spot_id = null } = data
    
    if (!parking_lot_id) {
      const error = new Error('停车场ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    const requestData = { parking_lot_id }
    if (spot_id) requestData.spot_id = spot_id
    
    return await apiClient.v1.post('/parking/enter', requestData)
  }
  
  static async exitParking(recordId) {
    if (!recordId) {
      const error = new Error('停车记录ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.post(`/parking/exit/${recordId}`)
  }
  
  static async getParkingHistory(params = {}) {
    const { page = 1, perPage = 10, status = null } = params
    
    const queryParams = {
      page,
      per_page: perPage
    }
    
    if (status) queryParams.status = status
    
    return await apiClient.v1.get('/parking/history', queryParams)
  }
  
  static async getActiveParking() {
    return await apiClient.v1.get('/users/active-parking')
  }
  
  static formatParkingLot(lot) {
    if (!lot) return null
    
    return {
      id: lot.id,
      name: lot.name || '',
      address: lot.address || '',
      latitude: lot.latitude || 0,
      longitude: lot.longitude || 0,
      totalSpots: lot.total_spots || 0,
      availableSpots: lot.available_spots || 0,
      baseRate: lot.base_rate || 0,
      peakMultiplier: lot.peak_multiplier || 1,
      isActive: lot.is_active,
      description: lot.description || ''
    }
  }
  
  static formatParkingRecord(record) {
    if (!record) return null
    
    return {
      id: record.id,
      userId: record.user_id,
      parkingLotId: record.parking_lot_id,
      spotId: record.spot_id,
      entryTime: record.entry_time,
      exitTime: record.exit_time,
      duration: record.duration,
      totalCost: record.total_cost,
      status: record.status
    }
  }
  
  static getOccupancyRate(lot) {
    if (!lot || lot.total_spots === 0) return 0
    const occupied = lot.total_spots - lot.available_spots
    return occupied / lot.total_spots
  }
  
  static getStatusType(lot) {
    const rate = this.getOccupancyRate(lot)
    if (rate < 0.5) return 'success'
    if (rate < 0.75) return 'warning'
    return 'danger'
  }
  
  static getStatusText(lot) {
    const rate = this.getOccupancyRate(lot)
    if (rate < 0.5) return '车位充足'
    if (rate < 0.75) return '车位紧张'
    return '车位繁忙'
  }
}

export default ParkingService
