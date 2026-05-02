import { apiClient } from '@/utils/apiClient'
import { handleError } from '@/utils/errorHandler'

export class PaymentService {
  static async createPayment(data) {
    const { 
      parking_record_id = null, 
      reservation_id = null, 
      amount, 
      payment_method = 'wechat' 
    } = data
    
    if (!amount || amount <= 0) {
      const error = new Error('支付金额无效')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    if (!parking_record_id && !reservation_id) {
      const error = new Error('请指定支付对象')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    const requestData = {
      amount: parseFloat(amount),
      payment_method
    }
    
    if (parking_record_id) requestData.parking_record_id = parking_record_id
    if (reservation_id) requestData.reservation_id = reservation_id
    
    return await apiClient.v1.post('/payments', requestData)
  }
  
  static async getPayment(paymentId) {
    if (!paymentId) {
      const error = new Error('支付ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.get(`/payments/${paymentId}`)
  }
  
  static async getPaymentHistory(params = {}) {
    const { page = 1, perPage = 10, status = null } = params
    
    const queryParams = {
      page,
      per_page: perPage
    }
    
    if (status) queryParams.status = status
    
    return await apiClient.v1.get('/payments/history', queryParams)
  }
  
  static async getUnpaidPayments() {
    return await apiClient.v1.get('/payments/unpaid')
  }
  
  static async processRecordPayment(recordId, data = {}) {
    const { payment_method = 'wechat' } = data
    
    if (!recordId) {
      const error = new Error('订单ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.post(`/payments/process/${recordId}`, { payment_method })
  }
  
  static formatPayment(payment) {
    if (!payment) return null
    
    return {
      id: payment.id,
      userId: payment.user_id,
      parkingRecordId: payment.parking_record_id,
      reservationId: payment.reservation_id,
      amount: payment.amount || 0,
      paymentMethod: payment.payment_method || 'online',
      transactionId: payment.transaction_id,
      status: payment.status,
      paymentTime: payment.payment_time,
      createdAt: payment.created_at
    }
  }
  
  static formatUnpaidItem(item) {
    if (!item) return null
    
    return {
      id: item.id,
      type: item.type || '停车费',
      parkingLotId: item.parking_lot_id,
      time: item.exit_time || item.entry_time || item.reservation_time,
      amount: item.total_cost || item.estimated_cost || 0
    }
  }
  
  static getStatusType(status) {
    const statusMap = {
      pending: 'warning',
      completed: 'success',
      failed: 'danger',
      refunded: 'info'
    }
    return statusMap[status] || 'info'
  }
  
  static getStatusText(status) {
    const statusMap = {
      pending: '待支付',
      completed: '支付成功',
      failed: '支付失败',
      refunded: '已退款'
    }
    return statusMap[status] || '未知'
  }
  
  static getPaymentMethodText(method) {
    const methodMap = {
      wechat: '微信支付',
      alipay: '支付宝',
      unionpay: '银联支付',
      online: '在线支付'
    }
    return methodMap[method] || method || '在线支付'
  }
  
  static calculateTotal(payments) {
    if (!payments || !Array.isArray(payments)) return 0
    return payments.reduce((total, p) => total + (p.amount || 0), 0)
  }
  
  static isCompleted(payment) {
    return payment?.status === 'completed'
  }
  
  static isPending(payment) {
    return payment?.status === 'pending'
  }
}

export default PaymentService
