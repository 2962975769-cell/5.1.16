<template>
  <div class="parking-map-container">
    <el-row :gutter="20">
      <el-col :span="16">
        <el-card class="map-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">
                <el-icon><MapLocation /></el-icon>
                实时车位地图
              </span>
              <el-button type="primary" size="small" @click="refreshMap">
                <el-icon><Refresh /></el-icon>
                刷新
              </el-button>
            </div>
          </template>
          
          <div class="map-placeholder">
            <div class="map-info">
              <el-icon :size="64" :color="'#409EFF'"><MapLocation /></el-icon>
              <h3>智享停车地图服务</h3>
              <p>接入高德地图API，显示附近停车场实时位置</p>
              <p class="hint">请配置高德地图API Key以启用完整地图功能</p>
            </div>
            
            <div class="mock-map">
              <div 
                v-for="lot in parkingLots" 
                :key="lot.id"
                class="map-marker"
                :class="getMarkerClass(lot)"
                @click="selectParkingLot(lot)"
              >
                <el-icon :size="20"><OfficeBuilding /></el-icon>
                <div class="marker-info">
                  <div class="marker-name">{{ lot.name }}</div>
                  <div class="marker-spots">可用: {{ lot.available_spots }}</div>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="8">
        <el-card class="detail-card" v-if="selectedLot">
          <template #header>
            <span class="card-title">{{ selectedLot.name }}</span>
          </template>
          
          <div class="lot-detail">
            <div class="detail-item">
              <span class="detail-label">地址</span>
              <span class="detail-value">{{ selectedLot.address }}</span>
            </div>
            
            <div class="detail-item">
              <span class="detail-label">总车位</span>
              <span class="detail-value">{{ selectedLot.total_spots }}</span>
            </div>
            
            <div class="detail-item">
              <span class="detail-label">可用车位</span>
              <span class="detail-value available">{{ selectedLot.available_spots }}</span>
            </div>
            
            <div class="detail-item">
              <span class="detail-label">基础费率</span>
              <span class="detail-value price">¥{{ selectedLot.base_rate }}/小时</span>
            </div>
            
            <div class="detail-item prediction" v-if="lotPrediction">
              <div class="prediction-header">
                <el-icon><TrendCharts /></el-icon>
                <span>预测（未来15分钟）</span>
              </div>
              <div class="prediction-values">
                <div class="prediction-item">
                  <div class="prediction-label">占用率</div>
                  <div class="prediction-value">{{ (lotPrediction.predicted_occupancy_rate * 100).toFixed(1) }}%</div>
                </div>
                <div class="prediction-item">
                  <div class="prediction-label">动态价格</div>
                  <div class="prediction-value price">¥{{ lotPrediction.dynamic_price }}/小时</div>
                </div>
              </div>
            </div>
            
            <div class="action-buttons">
              <el-button type="primary" class="action-btn" @click="showReserveDialog">
                <el-icon><Calendar /></el-icon>
                预约车位
              </el-button>
              <el-button type="success" class="action-btn" @click="navigateToLot">
                <el-icon><Guide /></el-icon>
                导航前往
              </el-button>
            </div>
          </div>
        </el-card>
        
        <el-card class="legend-card" v-else>
          <template #header>
            <span class="card-title">地图图例</span>
          </template>
          <div class="legend-list">
            <div class="legend-item">
              <div class="legend-dot available"></div>
              <span>车位充足</span>
            </div>
            <div class="legend-item">
              <div class="legend-dot normal"></div>
              <span>车位紧张</span>
            </div>
            <div class="legend-item">
              <div class="legend-dot busy"></div>
              <span>车位繁忙</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog
      v-model="reserveDialogVisible"
      title="预约停车位"
      width="500px"
    >
      <el-form :model="reserveForm" label-width="100px">
        <el-form-item label="停车场">
          <el-input :value="selectedLot?.name" disabled />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="reserveForm.start_time"
            type="datetime"
            placeholder="选择开始时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker
            v-model="reserveForm.end_time"
            type="datetime"
            placeholder="选择结束时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="reserveDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitReservation" :loading="reserving">
          确认预约
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { parking, predictions, reservations } from '@/api'

export default {
  name: 'ParkingMap',
  
  setup() {
    const parkingLots = ref([])
    const selectedLot = ref(null)
    const lotPrediction = ref(null)
    const reserveDialogVisible = ref(false)
    const reserving = ref(false)
    
    const reserveForm = reactive({
      start_time: null,
      end_time: null
    })
    
    const getMarkerClass = (lot) => {
      const ratio = lot.available_spots / lot.total_spots
      if (ratio > 0.5) return 'available'
      if (ratio > 0.2) return 'normal'
      return 'busy'
    }
    
    const fetchParkingLots = async () => {
      try {
        const resp = await parking.getParkingLots({ per_page: 50 })
        parkingLots.value = resp.data.parking_lots || []
      } catch (error) {
        console.error('Fetch parking lots error:', error)
        parkingLots.value = [
          { id: 1, name: '中心广场停车场', address: '市中心广场地下', total_spots: 200, available_spots: 150, base_rate: 5.0, latitude: 39.9042, longitude: 116.4074 },
          { id: 2, name: '科技园区停车场', address: '高新科技园区A区', total_spots: 500, available_spots: 180, base_rate: 4.0, latitude: 39.9142, longitude: 116.4174 },
          { id: 3, name: '购物中心停车场', address: '幸福购物中心B1层', total_spots: 300, available_spots: 45, base_rate: 6.0, latitude: 39.8942, longitude: 116.3974 }
        ]
      }
    }
    
    const selectParkingLot = async (lot) => {
      selectedLot.value = lot
      
      try {
        const resp = await predictions.getPrediction(lot.id, {})
        lotPrediction.value = resp.data
      } catch (error) {
        console.error('Fetch prediction error:', error)
        lotPrediction.value = {
          predicted_occupancy_rate: 1 - (lot.available_spots / lot.total_spots),
          dynamic_price: lot.base_rate * 1.2
        }
      }
    }
    
    const refreshMap = () => {
      fetchParkingLots()
      ElMessage.success('地图已刷新')
    }
    
    const showReserveDialog = () => {
      reserveDialogVisible.value = true
    }
    
    const submitReservation = async () => {
      if (!reserveForm.start_time || !reserveForm.end_time) {
        ElMessage.warning('请选择预约时间')
        return
      }
      
      reserving.value = true
      
      try {
        await reservations.create({
          parking_lot_id: selectedLot.value.id,
          start_time: reserveForm.start_time,
          end_time: reserveForm.end_time
        })
        
        ElMessage.success('预约成功')
        reserveDialogVisible.value = false
      } catch (error) {
        console.error('Reservation error:', error)
      } finally {
        reserving.value = false
      }
    }
    
    const navigateToLot = () => {
      if (selectedLot.value) {
        ElMessage.info(`正在导航到: ${selectedLot.value.name}`)
      }
    }
    
    onMounted(() => {
      fetchParkingLots()
    })
    
    return {
      parkingLots,
      selectedLot,
      lotPrediction,
      reserveDialogVisible,
      reserving,
      reserveForm,
      getMarkerClass,
      selectParkingLot,
      refreshMap,
      showReserveDialog,
      submitReservation,
      navigateToLot
    }
  }
}
</script>

<style scoped>
.parking-map-container {
  padding: 0;
}

.map-card {
  height: calc(100vh - 140px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 8px;
}

.map-placeholder {
  position: relative;
  height: 100%;
  min-height: 400px;
  background: linear-gradient(135deg, #e8f4fc 0%, #f0f9eb 100%);
  border-radius: 8px;
}

.map-info {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  z-index: 1;
  opacity: 0.6;
}

.map-info h3 {
  margin: 15px 0 10px;
  color: #606266;
}

.map-info p {
  color: #909399;
  margin: 5px 0;
}

.map-info .hint {
  font-size: 12px;
  color: #c0c4cc;
}

.mock-map {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 400px;
}

.map-marker {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 15px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  transition: all 0.3s ease;
  border-left: 4px solid #409EFF;
}

.map-marker:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
}

.map-marker.available {
  border-left-color: #67C23A;
}

.map-marker.normal {
  border-left-color: #E6A23C;
}

.map-marker.busy {
  border-left-color: #F56C6C;
}

.map-marker:nth-child(1) { top: 20%; left: 30%; }
.map-marker:nth-child(2) { top: 50%; left: 60%; }
.map-marker:nth-child(3) { top: 70%; left: 25%; }

.marker-name {
  font-weight: bold;
  color: #303133;
  font-size: 13px;
}

.marker-spots {
  font-size: 12px;
  color: #909399;
  margin-top: 3px;
}

.detail-card,
.legend-card {
  margin-bottom: 20px;
}

.lot-detail {
  padding: 10px 0;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #ebeef5;
}

.detail-item:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.detail-label {
  color: #909399;
}

.detail-value {
  font-weight: 500;
  color: #303133;
}

.detail-value.available {
  color: #67C23A;
}

.detail-value.price {
  color: #f56c6c;
  font-size: 18px;
}

.prediction {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 15px;
  border-bottom: none !important;
  margin-bottom: 0 !important;
}

.prediction-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
  color: #606266;
  margin-bottom: 12px;
}

.prediction-values {
  display: flex;
  justify-content: space-around;
}

.prediction-item {
  text-align: center;
}

.prediction-label {
  font-size: 12px;
  color: #909399;
}

.prediction-value {
  font-size: 18px;
  font-weight: bold;
  color: #409EFF;
  margin-top: 4px;
}

.prediction-value.price {
  color: #f56c6c;
}

.action-buttons {
  margin-top: 20px;
}

.action-btn {
  width: 100%;
  margin-bottom: 10px;
}

.legend-list {
  padding: 10px 0;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.legend-dot.available {
  background: #67C23A;
}

.legend-dot.normal {
  background: #E6A23C;
}

.legend-dot.busy {
  background: #F56C6C;
}
</style>
