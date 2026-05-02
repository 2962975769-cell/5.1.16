import { apiClient } from '@/utils/apiClient'
import { handleError } from '@/utils/errorHandler'

export class PredictionService {
  static async getPrediction(lotId, params = {}) {
    const { minutes = 15 } = params
    
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.get(`/predictions/${lotId}`, { minutes })
  }
  
  static async getBatchPredictions(lotIds, params = {}) {
    const { minutes = 15 } = params
    
    if (!lotIds || lotIds.length === 0) {
      const error = new Error('停车场ID列表不能为空')
      return { success: false, error }
    }
    
    return await apiClient.v1.post('/predictions/batch', {
      parking_lot_ids: lotIds,
      minutes
    })
  }
  
  static async getAllPredictions(params = {}) {
    const { minutes = 15 } = params
    return await apiClient.v1.get('/predictions/all', { minutes })
  }
  
  static async getRecommendations(params = {}) {
    const { lat = null, lng = null, radius = 5.0, minutes = 15 } = params
    
    const queryParams = { minutes }
    
    if (lat && lng) {
      queryParams.lat = lat
      queryParams.lng = lng
      queryParams.radius = radius
    }
    
    return await apiClient.v1.get('/predictions/recommendations', queryParams)
  }
  
  static async getCurrentWeather(params = {}) {
    const { location = 'default' } = params
    return await apiClient.v1.get('/weather/current', { location })
  }
  
  static async getCurrentTraffic(params = {}) {
    const { parking_lot_id = null } = params
    
    const queryParams = {}
    if (parking_lot_id) queryParams.parking_lot_id = parking_lot_id
    
    return await apiClient.v1.get('/traffic/current', queryParams)
  }
  
  static async trainModel(params = {}) {
    const { parking_lot_id = null, epochs = 50, batch_size = 32 } = params
    
    const requestData = {
      epochs,
      batch_size
    }
    
    if (parking_lot_id) requestData.parking_lot_id = parking_lot_id
    
    return await apiClient.v1.post('/predictions/train', requestData)
  }
  
  static formatPrediction(prediction) {
    if (!prediction) return null
    
    return {
      parkingLotId: prediction.parking_lot_id,
      targetTime: prediction.target_time,
      predictedOccupancyRate: prediction.predicted_occupancy_rate || 0,
      predictedAvailableSpots: prediction.predicted_available_spots || 0,
      dynamicPrice: prediction.dynamic_price || 0,
      confidence: prediction.confidence || 0,
      modelVersion: prediction.model_version
    }
  }
  
  static getOccupancyStatus(occupancyRate) {
    if (occupancyRate < 0.3) return { type: 'success', text: '低峰', color: '#67C23A' }
    if (occupancyRate < 0.5) return { type: 'primary', text: '正常', color: '#409EFF' }
    if (occupancyRate < 0.7) return { type: 'warning', text: '紧张', color: '#E6A23C' }
    if (occupancyRate < 0.85) return { type: 'warning', text: '高峰', color: '#F56C6C' }
    return { type: 'danger', text: '极高峰', color: '#F5222D' }
  }
  
  static isPeakHour(hour = null) {
    const h = hour ?? new Date().getHours()
    return (7 <= h && h < 10) || (17 <= h && h < 20)
  }
}

export default PredictionService
