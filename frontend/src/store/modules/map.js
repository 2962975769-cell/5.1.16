import { MapService } from '@/services'
import { handleError } from '@/utils/errorHandler'

const state = {
  currentLocation: null,
  mapConfig: null,
  trafficStatus: null,
  direction: null,
  loading: false,
  error: null
}

const getters = {
  currentLocation: state => state.currentLocation,
  mapConfig: state => state.mapConfig,
  trafficStatus: state => state.trafficStatus,
  direction: state => state.direction,
  mapLoading: state => state.loading,
  mapError: state => state.error,
  hasLocation: state => state.currentLocation !== null
}

const mutations = {
  SET_CURRENT_LOCATION(state, location) {
    state.currentLocation = location
  },
  
  SET_MAP_CONFIG(state, config) {
    state.mapConfig = config
  },
  
  SET_TRAFFIC_STATUS(state, traffic) {
    state.trafficStatus = traffic
  },
  
  SET_DIRECTION(state, direction) {
    state.direction = direction
  },
  
  SET_LOADING(state, loading) {
    state.loading = loading
  },
  
  SET_ERROR(state, error) {
    state.error = error
  },
  
  CLEAR_MAP_STATE(state) {
    state.currentLocation = null
    state.mapConfig = null
    state.trafficStatus = null
    state.direction = null
    state.error = null
  }
}

const actions = {
  async fetchMapConfig({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await MapService.getMapConfig()
      
      if (result.success) {
        commit('SET_MAP_CONFIG', result.data)
        
        if (result.data?.default_center) {
          commit('SET_CURRENT_LOCATION', {
            longitude: result.data.default_center.longitude,
            latitude: result.data.default_center.latitude
          })
        }
        
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: false })
      commit('SET_ERROR', appError)
      commit('SET_CURRENT_LOCATION', {
        longitude: 116.4074,
        latitude: 39.9042
      })
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchTrafficStatus({ commit, state }, params = {}) {
    const { longitude, latitude, radius = 3000 } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const lng = longitude || state.currentLocation?.longitude
      const lat = latitude || state.currentLocation?.latitude
      
      if (!lng || !lat) {
        commit('SET_LOADING', false)
        return { success: false, error: new Error('位置信息不足') }
      }
      
      const result = await MapService.getTrafficStatus({
        longitude: lng,
        latitude: lat,
        radius
      })
      
      if (result.success) {
        commit('SET_TRAFFIC_STATUS', result.data)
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
  
  async fetchDirection({ commit }, params) {
    const { originLng, originLat, destLng, destLat, strategy = 0 } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await MapService.getDirection({
        origin_lng: originLng,
        origin_lat: originLat,
        dest_lng: destLng,
        dest_lat: destLat,
        strategy
      })
      
      if (result.success) {
        commit('SET_DIRECTION', result.data)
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
  
  async setCurrentLocation({ commit }, location) {
    commit('SET_CURRENT_LOCATION', location)
    return { success: true, data: location }
  },
  
  clearMapState({ commit }) {
    commit('CLEAR_MAP_STATE')
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
