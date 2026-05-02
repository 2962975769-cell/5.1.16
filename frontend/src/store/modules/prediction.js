import { PredictionService } from '@/services'
import { handleError } from '@/utils/errorHandler'

const state = {
  predictions: [],
  currentPrediction: null,
  recommendations: [],
  weather: null,
  traffic: null,
  loading: false,
  error: null
}

const getters = {
  predictions: state => state.predictions,
  currentPrediction: state => state.currentPrediction,
  recommendations: state => state.recommendations,
  currentWeather: state => state.weather,
  currentTraffic: state => state.traffic,
  predictionLoading: state => state.loading,
  predictionError: state => state.error,
  hasRecommendations: state => state.recommendations?.length > 0
}

const mutations = {
  SET_PREDICTIONS(state, predictions) {
    state.predictions = predictions || []
  },
  
  SET_CURRENT_PREDICTION(state, prediction) {
    state.currentPrediction = prediction
  },
  
  SET_RECOMMENDATIONS(state, recommendations) {
    state.recommendations = recommendations || []
  },
  
  SET_WEATHER(state, weather) {
    state.weather = weather
  },
  
  SET_TRAFFIC(state, traffic) {
    state.traffic = traffic
  },
  
  SET_LOADING(state, loading) {
    state.loading = loading
  },
  
  SET_ERROR(state, error) {
    state.error = error
  },
  
  CLEAR_PREDICTION_STATE(state) {
    state.predictions = []
    state.currentPrediction = null
    state.recommendations = []
    state.weather = null
    state.traffic = null
    state.error = null
  }
}

const actions = {
  async fetchPrediction({ commit }, params) {
    const { lotId, minutes = 15 } = params || {}
    
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PredictionService.getPrediction(lotId, { minutes })
      
      if (result.success) {
        commit('SET_CURRENT_PREDICTION', result.data)
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchAllPredictions({ commit }, params = {}) {
    const { minutes = 15 } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PredictionService.getAllPredictions({ minutes })
      
      if (result.success) {
        commit('SET_PREDICTIONS', result.data.predictions)
        return { success: true, data: result.data.predictions }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchRecommendations({ commit }, params = {}) {
    const { 
      lat = null, 
      lng = null, 
      radius = 5.0, 
      minutes = 15 
    } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PredictionService.getRecommendations({
        lat, lng, radius, minutes
      })
      
      if (result.success) {
        commit('SET_RECOMMENDATIONS', result.data.recommendations)
        return { success: true, data: result.data.recommendations }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchCurrentWeather({ commit }, params = {}) {
    const { location = 'default' } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PredictionService.getCurrentWeather({ location })
      
      if (result.success) {
        commit('SET_WEATHER', result.data)
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: false })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchCurrentTraffic({ commit }, params = {}) {
    const { parking_lot_id = null } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PredictionService.getCurrentTraffic({ parking_lot_id })
      
      if (result.success) {
        commit('SET_TRAFFIC', result.data)
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: false })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async trainModel({ commit }, params = {}) {
    const { parking_lot_id = null, epochs = 50, batch_size = 32 } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PredictionService.trainModel({
        parking_lot_id, epochs, batch_size
      })
      
      if (result.success) {
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  clearError({ commit }) {
    commit('SET_ERROR', null)
  },
  
  clearPredictionState({ commit }) {
    commit('CLEAR_PREDICTION_STATE')
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
