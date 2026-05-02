import { apiClient } from '@/utils/apiClient'
import { handleError } from '@/utils/errorHandler'

export class MapService {
  static async geocode(address, params = {}) {
    const { city = null } = params
    
    if (!address) {
      const error = new Error('地址不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    const queryParams = { address }
    if (city) queryParams.city = city
    
    return await apiClient.v1.get('/map/geocode', queryParams)
  }
  
  static async reverseGeocode(longitude, latitude) {
    if (!longitude || !latitude) {
      const error = new Error('经纬度不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.get('/map/reverse-geocode', {
      longitude,
      latitude
    })
  }
  
  static async getDirection(params) {
    const { 
      origin_lng, 
      origin_lat, 
      dest_lng, 
      dest_lat, 
      strategy = 0 
    } = params
    
    if (!origin_lng || !origin_lat || !dest_lng || !dest_lat) {
      const error = new Error('起点和终点坐标不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.get('/map/direction', {
      origin_lng,
      origin_lat,
      dest_lng,
      dest_lat,
      strategy
    })
  }
  
  static async getTrafficStatus(params) {
    const { longitude, latitude, radius = 3000 } = params
    
    if (!longitude || !latitude) {
      const error = new Error('经纬度不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.get('/map/traffic', {
      longitude,
      latitude,
      radius
    })
  }
  
  static async getNavigationToLot(lotId, params = {}) {
    const { user_lng = null, user_lat = null } = params
    
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    const queryParams = {}
    if (user_lng && user_lat) {
      queryParams.user_lng = user_lng
      queryParams.user_lat = user_lat
    }
    
    return await apiClient.v1.get(`/map/navigation/${lotId}`, queryParams)
  }
  
  static async getMapConfig() {
    return await apiClient.v1.get('/map/config')
  }
  
  static formatDirection(direction) {
    if (!direction) return null
    
    return {
      distance: direction.distance || 0,
      duration: direction.duration || 0,
      tolls: direction.tolls || 0,
      trafficLights: direction.traffic_lights || 0,
      steps: direction.steps || []
    }
  }
  
  static formatTrafficStatus(traffic) {
    if (!traffic) return null
    
    return {
      overallStatus: traffic.overall_status,
      statusDescription: traffic.status_description,
      averageSpeed: traffic.average_speed || 0,
      roadCounts: traffic.road_counts || {},
      roads: traffic.roads || []
    }
  }
  
  static getTrafficLevel(traffic) {
    if (!traffic || !traffic.overall_status) {
      return { type: 'info', text: '未知', color: '#909399' }
    }
    
    const levelMap = {
      smooth: { type: 'success', text: '畅通', color: '#67C23A' },
      slow: { type: 'warning', text: '缓行', color: '#E6A23C' },
      congested: { type: 'warning', text: '拥堵', color: '#F56C6C' },
      blocked: { type: 'danger', text: '严重拥堵', color: '#F5222D' }
    }
    
    return levelMap[traffic.overall_status] || levelMap.smooth
  }
  
  static formatDuration(seconds) {
    if (!seconds || seconds < 0) return '未知'
    
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (hours > 0) {
      return `${hours}小时${minutes}分钟`
    }
    return `${minutes}分钟`
  }
  
  static formatDistance(meters) {
    if (!meters || meters < 0) return '未知'
    
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(1)}公里`
    }
    return `${meters}米`
  }
  
  static generateNavigationUrl(lot, userPosition = null) {
    if (!lot) return ''
    
    const baseUrl = 'amapuri://route/plan/'
    const params = []
    
    params.push(`did=`)
    params.push(`dlat=${lot.latitude}`)
    params.push(`dlon=${lot.longitude}`)
    params.push(`dname=${encodeURIComponent(lot.name)}`)
    params.push('dev=0')
    params.push('t=0')
    
    if (userPosition && userPosition.latitude && userPosition.longitude) {
      params.unshift(`slat=${userPosition.latitude}`)
      params.unshift(`slon=${userPosition.longitude}`)
      params.unshift(`sname=${encodeURIComponent('当前位置')}`)
      params.unshift(`sid=`)
    }
    
    return `${baseUrl}?${params.join('&')}`
  }
}

export default MapService
