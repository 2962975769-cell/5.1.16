import { ElMessage, ElMessageBox } from 'element-plus'
import router from '@/router'

export const ErrorType = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  AUTH_ERROR: 'AUTH_ERROR',
  PERMISSION_ERROR: 'PERMISSION_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND_ERROR: 'NOT_FOUND_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
}

export class AppError extends Error {
  constructor(type, message, originalError = null) {
    super(message)
    this.type = type
    this.originalError = originalError
    this.timestamp = new Date().toISOString()
  }
}

export const errorMessages = {
  [ErrorType.NETWORK_ERROR]: '网络连接失败，请检查您的网络连接',
  [ErrorType.TIMEOUT_ERROR]: '请求超时，请稍后重试',
  [ErrorType.AUTH_ERROR]: '登录已过期，请重新登录',
  [ErrorType.PERMISSION_ERROR]: '您没有权限访问此资源',
  [ErrorType.VALIDATION_ERROR]: '输入数据验证失败',
  [ErrorType.NOT_FOUND_ERROR]: '请求的资源不存在',
  [ErrorType.SERVER_ERROR]: '服务器错误，请稍后重试',
  [ErrorType.UNKNOWN_ERROR]: '发生未知错误'
}

const classifyingError = (error) => {
  if (!error) {
    return new AppError(ErrorType.UNKNOWN_ERROR, errorMessages[ErrorType.UNKNOWN_ERROR])
  }
  
  if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
    return new AppError(ErrorType.TIMEOUT_ERROR, errorMessages[ErrorType.TIMEOUT_ERROR], error)
  }
  
  if (!error.response) {
    return new AppError(ErrorType.NETWORK_ERROR, errorMessages[ErrorType.NETWORK_ERROR], error)
  }
  
  const { status, data } = error.response
  
  switch (status) {
    case 401:
      return new AppError(ErrorType.AUTH_ERROR, data?.error || errorMessages[ErrorType.AUTH_ERROR], error)
    case 403:
      return new AppError(ErrorType.PERMISSION_ERROR, data?.error || errorMessages[ErrorType.PERMISSION_ERROR], error)
    case 404:
      return new AppError(ErrorType.NOT_FOUND_ERROR, data?.error || errorMessages[ErrorType.NOT_FOUND_ERROR], error)
    case 422:
    case 400:
      return new AppError(ErrorType.VALIDATION_ERROR, data?.error || errorMessages[ErrorType.VALIDATION_ERROR], error)
    case 500:
      return new AppError(ErrorType.SERVER_ERROR, data?.error || errorMessages[ErrorType.SERVER_ERROR], error)
    default:
      return new AppError(ErrorType.UNKNOWN_ERROR, data?.error || errorMessages[ErrorType.UNKNOWN_ERROR], error)
  }
}

export const handleError = (error, options = {}) => {
  const {
    showMessage = true,
    defaultMessage = null,
    onAuthError = null,
    silent = false
  } = options
  
  const appError = classifyingError(error)
  
  if (silent) {
    console.warn('Silent error:', appError)
    return appError
  }
  
  if (appError.type === ErrorType.AUTH_ERROR) {
    if (onAuthError) {
      onAuthError()
    } else {
      localStorage.removeItem('token')
      
      ElMessageBox.confirm(
        appError.message,
        '登录提示',
        {
          confirmButtonText: '去登录',
          cancelButtonText: '取消',
          type: 'warning',
          showCancelButton: false
        }
      ).then(() => {
        router.push({ name: 'Login', query: { redirect: router.currentRoute.value.fullPath } })
      }).catch(() => {})
    }
    return appError
  }
  
  if (showMessage && appError.message) {
    const message = defaultMessage || appError.message
    
    switch (appError.type) {
      case ErrorType.AUTH_ERROR:
      case ErrorType.PERMISSION_ERROR:
        ElMessage.warning(message)
        break
      case ErrorType.NETWORK_ERROR:
      case ErrorType.TIMEOUT_ERROR:
      case ErrorType.SERVER_ERROR:
        ElMessage.error(message)
        break
      case ErrorType.VALIDATION_ERROR:
        ElMessage.warning(message)
        break
      default:
        ElMessage.error(message)
    }
  }
  
  console.error('Handled error:', appError)
  return appError
}

export const isNetworkError = (error) => {
  return error?.type === ErrorType.NETWORK_ERROR
}

export const isAuthError = (error) => {
  return error?.type === ErrorType.AUTH_ERROR
}

export const isServerError = (error) => {
  return error?.type === ErrorType.SERVER_ERROR
}

export const createSafeHandler = (handler, options = {}) => {
  return async (...args) => {
    try {
      return await handler(...args)
    } catch (error) {
      return handleError(error, options)
    }
  }
}

export default {
  ErrorType,
  AppError,
  errorMessages,
  handleError,
  isNetworkError,
  isAuthError,
  isServerError,
  createSafeHandler
}
