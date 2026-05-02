import axios from 'axios'
import { handleError, AppError, ErrorType } from './errorHandler'

const V1_BASE_URL = '/api/v1'
const ADMIN_BASE_URL = '/api/admin'

const createAxiosInstance = (baseURL) => {
  const instance = axios.create({
    baseURL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json'
    }
  })
  
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    },
    (error) => {
      return Promise.reject(error)
    }
  )
  
  instance.interceptors.response.use(
    (response) => {
      return response
    },
    (error) => {
      return Promise.reject(error)
    }
  )
  
  return instance
}

const v1Client = createAxiosInstance(V1_BASE_URL)
const adminClient = createAxiosInstance(ADMIN_BASE_URL)

const executeRequest = async (requestFn, options = {}) => {
  const {
    showError = true,
    defaultError = null,
    onAuthError = null,
    throwError = false
  } = options
  
  try {
    const response = await requestFn()
    return {
      success: true,
      data: response.data,
      status: response.status
    }
  } catch (error) {
    const appError = handleError(error, {
      showMessage: showError,
      defaultMessage: defaultError,
      onAuthError
    })
    
    if (throwError) {
      throw appError
    }
    
    return {
      success: false,
      error: appError,
      data: null
    }
  }
}

export const apiClient = {
  v1: {
    get: async (url, params = {}, options = {}) => {
      return executeRequest(
        () => v1Client.get(url, { params }),
        options
      )
    },
    
    post: async (url, data = {}, options = {}) => {
      return executeRequest(
        () => v1Client.post(url, data),
        options
      )
    },
    
    put: async (url, data = {}, options = {}) => {
      return executeRequest(
        () => v1Client.put(url, data),
        options
      )
    },
    
    delete: async (url, options = {}) => {
      return executeRequest(
        () => v1Client.delete(url),
        options
      )
    }
  },
  
  admin: {
    get: async (url, params = {}, options = {}) => {
      return executeRequest(
        () => adminClient.get(url, { params }),
        options
      )
    },
    
    post: async (url, data = {}, options = {}) => {
      return executeRequest(
        () => adminClient.post(url, data),
        options
      )
    },
    
    put: async (url, data = {}, options = {}) => {
      return executeRequest(
        () => adminClient.put(url, data),
        options
      )
    },
    
    delete: async (url, options = {}) => {
      return executeRequest(
        () => adminClient.delete(url),
        options
      )
    }
  }
}

export default apiClient
