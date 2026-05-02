import { apiClient } from '@/utils/apiClient'
import { handleError } from '@/utils/errorHandler'
import dayjs from 'dayjs'

export class ReservationService {
  static async createReservation(data) {
    const { parking_lot_id, start_time, end_time, spot_id = null } = data
    
    if (!parking_lot_id) {
      const error = new Error('停车场ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    if (!start_time || !end_time) {
      const error = new Error('请选择开始和结束时间')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    const startTime = dayjs(start_time)
    const endTime = dayjs(end_time)
    
    if (endTime.isBefore(startTime)) {
      const error = new Error('结束时间必须晚于开始时间')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    if (startTime.isBefore(dayjs())) {
      const error = new Error('开始时间不能早于当前时间')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    const requestData = {
      parking_lot_id,
      start_time: startTime.format('YYYY-MM-DD HH:mm:ss'),
      end_time: endTime.format('YYYY-MM-DD HH:mm:ss')
    }
    
    if (spot_id) requestData.spot_id = spot_id
    
    return await apiClient.v1.post('/reservations', requestData)
  }
  
  static async getMyReservations(params = {}) {
    const { page = 1, perPage = 10, status = null } = params
    
    const queryParams = {
      page,
      per_page: perPage
    }
    
    if (status) queryParams.status = status
    
    return await apiClient.v1.get('/reservations', queryParams)
  }
  
  static async getReservation(reservationId) {
    if (!reservationId) {
      const error = new Error('预约ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.get(`/reservations/${reservationId}`)
  }
  
  static async cancelReservation(reservationId) {
    if (!reservationId) {
      const error = new Error('预约ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.delete(`/reservations/${reservationId}`)
  }
  
  static formatReservation(reservation) {
    if (!reservation) return null
    
    return {
      id: reservation.id,
      userId: reservation.user_id,
      parkingLotId: reservation.parking_lot_id,
      spotId: reservation.spot_id,
      reservationTime: reservation.reservation_time,
      startTime: reservation.start_time,
      endTime: reservation.end_time,
      estimatedCost: reservation.estimated_cost,
      status: reservation.status,
      createdAt: reservation.created_at
    }
  }
  
  static getStatusType(status) {
    const statusMap = {
      pending: 'warning',
      confirmed: 'success',
      cancelled: 'info',
      completed: 'primary'
    }
    return statusMap[status] || 'info'
  }
  
  static getStatusText(status) {
    const statusMap = {
      pending: '待确认',
      confirmed: '已确认',
      cancelled: '已取消',
      completed: '已完成'
    }
    return statusMap[status] || '未知'
  }
  
  static isActive(reservation) {
    if (!reservation) return false
    return reservation.status === 'pending' || reservation.status === 'confirmed'
  }
  
  static canCancel(reservation) {
    if (!reservation) return false
    if (reservation.status !== 'confirmed') return false
    
    const startTime = dayjs(reservation.start_time)
    return startTime.isAfter(dayjs())
  }
  
  static getDurationMinutes(startTime, endTime) {
    if (!startTime || !endTime) return 0
    return dayjs(endTime).diff(dayjs(startTime), 'minute')
  }
  
  static getDurationText(startTime, endTime) {
    const minutes = this.getDurationMinutes(startTime, endTime)
    if (minutes < 60) return `${minutes}分钟`
    
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    
    if (remainingMinutes === 0) return `${hours}小时`
    return `${hours}小时${remainingMinutes}分钟`
  }
}

export default ReservationService
