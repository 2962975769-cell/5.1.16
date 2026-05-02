<template>
  <div class="dashboard-container">
    <el-row :gutter="20" class="welcome-row">
      <el-col :span="24">
        <el-card class="welcome-card">
          <div class="welcome-content">
            <div>
              <h2 class="greeting">{{ greeting }}，{{ userName }}</h2>
              <p class="sub-greeting">欢迎使用智享停车，今天是 {{ today }}</p>
            </div>
            <div class="weather-info" v-if="weather">
              <el-icon :size="32"><Sunny /></el-icon>
              <div>
                <div class="temp">{{ weather.temperature }}°C</div>
                <div class="condition">{{ weather.weather_condition }}</div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="status-row">
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon icon-parking">
              <el-icon :size="32"><Parking /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ activeParking ? '进行中' : '无' }}</div>
              <div class="stat-label">当前停车</div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon icon-reservation">
              <el-icon :size="32"><Calendar /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ activeReservationsCount }}</div>
              <div class="stat-label">有效预约</div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon icon-history">
              <el-icon :size="32"><List /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ parkingStats?.total_parkings || 0 }}</div>
              <div class="stat-label">总停车次数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon icon-wallet">
              <el-icon :size="32"><Wallet /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">¥{{ parkingStats?.total_spent || 0 }}</div>
              <div class="stat-label">总消费金额</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="main-row">
      <el-col :xs="24" :lg="14">
        <el-card class="recommendations-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">
                <el-icon><Star /></el-icon>
                推荐停车场
              </span>
              <el-button type="primary" link @click="goToMap">
                查看更多
                <el-icon><ArrowRight /></el-icon>
              </el-button>
            </div>
          </template>
          
          <el-table :data="recommendations" v-loading="recommendationsLoading" style="width: 100%">
            <el-table-column prop="parking_lot.name" label="停车场名称">
              <template #default="scope">
                <div class="parking-lot-info">
                  <el-icon :color="'#409EFF'"><OfficeBuilding /></el-icon>
                  <div>
                    <div class="lot-name">{{ scope.row.parking_lot.name }}</div>
                    <div class="lot-address">{{ scope.row.parking_lot.address }}</div>
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="parking_lot.total_spots" label="车位状态" width="140">
              <template #default="scope">
                <div>
                  <el-progress 
                    :percentage="getOccupancyPercent(scope.row)" 
                    :color="getProgressColor(scope.row)"
                    :stroke-width="10"
                  />
                  <div class="spot-count">
                    可用: {{ scope.row.prediction.predicted_available_spots }} / {{ scope.row.parking_lot.total_spots }}
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="prediction.dynamic_price" label="动态价格" width="100">
              <template #default="scope">
                <div class="price-tag">
                  <span class="currency">¥</span>
                  <span class="price">{{ scope.row.prediction.dynamic_price }}</span>
                  <span class="unit">/小时</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="scope">
                <el-button type="primary" size="small" @click="navigateToLot(scope.row.parking_lot.id)">
                  导航
                </el-button>
                <el-button type="success" size="small" @click="showReserveDialog(scope.row)">
                  预约
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty v-if="!recommendationsLoading && recommendations.length === 0" description="暂无推荐停车场" />
        </el-card>
      </el-col>
      
      <el-col :xs="24" :lg="10">
        <el-card class="active-parking-card" v-if="activeParking">
          <template #header>
            <span class="card-title">
              <el-icon><Timer /></el-icon>
              正在停车
            </span>
          </template>
          
          <div class="active-parking-info">
            <div class="parking-detail">
              <div class="label">停车场</div>
              <div class="value">{{ activeParking.parking_lot?.name || '-' }}</div>
            </div>
            <div class="parking-detail">
              <div class="label">入场时间</div>
              <div class="value">{{ formatTime(activeParking.record.entry_time) }}</div>
            </div>
            <div class="parking-detail">
              <div class="label">已停时长</div>
              <div class="value time-highlight">{{ activeParking.current_duration_minutes }} 分钟</div>
            </div>
            <div class="parking-detail">
              <div class="label">预估费用</div>
              <div class="value price-highlight">¥{{ activeParking.estimated_cost }}</div>
            </div>
            <el-button type="primary" class="exit-btn" @click="handleExitParking">
              结束停车
            </el-button>
          </div>
        </el-card>
        
        <el-card class="quick-actions-card">
          <template #header>
            <span class="card-title">
              <el-icon><Operation /></el-icon>
              快捷操作
            </span>
          </template>
          
          <div class="quick-actions">
            <el-button 
              type="primary" 
              size="large" 
              class="action-btn"
              @click="goToMap"
            >
              <el-icon :size="24"><MapLocation /></el-icon>
              <span>查找车位</span>
            </el-button>
            
            <el-button 
              type="success" 
              size="large" 
              class="action-btn"
              @click="goToReservations"
            >
              <el-icon :size="24"><Calendar /></el-icon>
              <span>我的预约</span>
            </el-button>
            
            <el-button 
              type="warning" 
              size="large" 
              class="action-btn"
              @click="goToHistory"
            >
              <el-icon :size="24"><List /></el-icon>
              <span>停车记录</span>
            </el-button>
            
            <el-button 
              type="info" 
              size="large" 
              class="action-btn"
              @click="goToPayments"
            >
              <el-icon :size="24"><Wallet /></el-icon>
              <span>费用支付</span>
            </el-button>
          </div>
        </el-card>
        
        <el-card class="traffic-card">
          <template #header>
            <span class="card-title">
              <el-icon><TrendCharts /></el-icon>
              实时交通
            </span>
          </template>
          
          <div class="traffic-info" v-if="traffic">
            <div class="traffic-status" :class="traffic.overall_status">
              <el-icon :size="40" v-if="traffic.overall_status === 'smooth'"><CheckCircle /></el-icon>
              <el-icon :size="40" v-else-if="traffic.overall_status === 'slow'"><Warning /></el-icon>
              <el-icon :size="40" v-else><CircleClose /></el-icon>
              <div class="status-text">{{ traffic.status_description }}</div>
            </div>
            <div class="traffic-details">
              <div class="detail-item">
                <span class="detail-label">平均车速</span>
                <span class="detail-value">{{ traffic.average_speed }} km/h</span>
              </div>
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
          <el-input :value="selectedLot?.parking_lot?.name" disabled />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="reserveForm.start_time"
            type="datetime"
            placeholder="选择开始时间"
            :disabled-date="disabledPastDate"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker
            v-model="reserveForm.end_time"
            type="datetime"
            placeholder="选择结束时间"
            :disabled-date="disabledPastDate"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="预估费用">
          <div class="estimated-price">
            ¥{{ selectedLot?.prediction?.dynamic_price || 0 }} / 小时
          </div>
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
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'

export default {
  name: 'UserDashboard',
  
  setup() {
    const router = useRouter()
    const store = useStore()
    
    const reserving = ref(false)
    const reserveDialogVisible = ref(false)
    const selectedLot = ref(null)
    
    const reserveForm = reactive({
      start_time: null,
      end_time: null
    })
    
    const userName = computed(() => store.getters['auth/currentUser']?.username || '用户')
    const recommendations = computed(() => store.getters['prediction/recommendations'])
    const recommendationsLoading = computed(() => store.getters['prediction/predictionLoading'])
    const activeParking = computed(() => store.getters['parking/activeParking'])
    const activeReservations = computed(() => store.getters['reservation/activeReservations'])
    const parkingStats = computed(() => store.getters['user/stats'])
    const currentLocation = computed(() => store.getters['map/currentLocation'])
    const weather = computed(() => store.getters['prediction/currentWeather'])
    const traffic = computed(() => store.getters['prediction/currentTraffic'])
    
    const activeReservationsCount = computed(() => activeReservations.value?.length || 0)
    
    const greeting = computed(() => {
      const hour = new Date().getHours()
      if (hour < 6) return '夜深了'
      if (hour < 9) return '早上好'
      if (hour < 12) return '上午好'
      if (hour < 14) return '中午好'
      if (hour < 17) return '下午好'
      if (hour < 19) return '傍晚好'
      return '晚上好'
    })
    
    const today = computed(() => {
      return dayjs().format('YYYY年MM月DD日 dddd')
    })
    
    const disabledPastDate = (time) => {
      return time.getTime() < Date.now()
    }
    
    const getOccupancyPercent = (row) => {
      const lot = row.parking_lot
      const available = row.prediction.predicted_available_spots
      const occupied = lot.total_spots - available
      return Math.round((occupied / lot.total_spots) * 100)
    }
    
    const getProgressColor = (row) => {
      const percent = getOccupancyPercent(row)
      if (percent < 50) return '#67C23A'
      if (percent < 75) return '#E6A23C'
      return '#F56C6C'
    }
    
    const formatTime = (time) => {
      return time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-'
    }
    
    const fetchData = async () => {
      if (!currentLocation.value) {
        await store.dispatch('map/fetchMapConfig')
      }
      
      const location = currentLocation.value || { longitude: 116.4074, latitude: 39.9042 }
      
      await Promise.all([
        store.dispatch('prediction/fetchRecommendations', {
          lng: location.longitude,
          lat: location.latitude,
          limit: 10
        }),
        store.dispatch('parking/fetchActiveParking'),
        store.dispatch('reservation/fetchActiveReservations'),
        store.dispatch('user/fetchUserStats'),
        store.dispatch('prediction/fetchCurrentWeather', { location: 'default' }),
        store.dispatch('prediction/fetchCurrentTraffic')
      ])
    }
    
    const goToMap = () => {
      router.push('/user/map')
    }
    
    const goToReservations = () => {
      router.push('/user/reservations')
    }
    
    const goToHistory = () => {
      router.push('/user/history')
    }
    
    const goToPayments = () => {
      router.push('/user/payments')
    }
    
    const navigateToLot = (lotId) => {
      router.push(`/user/lots?id=${lotId}`)
    }
    
    const showReserveDialog = (lot) => {
      selectedLot.value = lot
      reserveForm.start_time = dayjs().add(1, 'hour').format('YYYY-MM-DD HH:mm:ss')
      reserveForm.end_time = dayjs().add(3, 'hour').format('YYYY-MM-DD HH:mm:ss')
      reserveDialogVisible.value = true
    }
    
    const submitReservation = async () => {
      if (!reserveForm.start_time || !reserveForm.end_time) {
        ElMessage.warning('请选择预约时间')
        return
      }
      
      reserving.value = true
      
      const result = await store.dispatch('reservation/createReservation', {
        parkingLotId: selectedLot.value.parking_lot.id,
        startTime: reserveForm.start_time,
        endTime: reserveForm.end_time
      })
      
      reserving.value = false
      
      if (result.success) {
        ElMessage.success('预约成功')
        reserveDialogVisible.value = false
        router.push('/user/reservations')
      }
    }
    
    const handleExitParking = async () => {
      if (!activeParking.value) return
      
      try {
        await ElMessageBox.confirm(
          `确定要结束停车吗？预估费用：¥${activeParking.value.estimated_cost}`,
          '提示',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        )
        
        const result = await store.dispatch('parking/exitParking', activeParking.value.record.id)
        
        if (result.success) {
          ElMessage.success('停车已结束')
          fetchData()
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('Exit parking error:', error)
        }
      }
    }
    
    onMounted(() => {
      fetchData()
    })
    
    return {
      reserving,
      reserveDialogVisible,
      selectedLot,
      weather,
      traffic,
      reserveForm,
      userName,
      greeting,
      today,
      recommendations,
      recommendationsLoading,
      activeParking,
      activeReservationsCount,
      parkingStats,
      disabledPastDate,
      getOccupancyPercent,
      getProgressColor,
      formatTime,
      goToMap,
      goToReservations,
      goToHistory,
      goToPayments,
      navigateToLot,
      showReserveDialog,
      submitReservation,
      handleExitParking
    }
  }
}
</script>

<style scoped>
.dashboard-container {
  padding: 0;
}

.welcome-row {
  margin-bottom: 20px;
}

.welcome-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  color: white;
}

.welcome-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.greeting {
  font-size: 24px;
  font-weight: bold;
  margin: 0 0 8px;
}

.sub-greeting {
  opacity: 0.85;
  margin: 0;
  font-size: 14px;
}

.weather-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.temp {
  font-size: 20px;
  font-weight: bold;
}

.condition {
  font-size: 14px;
  opacity: 0.85;
}

.status-row {
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 12px;
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-parking {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.icon-reservation {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.icon-history {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
}

.icon-wallet {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: white;
}

.stat-value {
  font-size: 22px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}

.main-row {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-weight: bold;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.parking-lot-info {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.lot-name {
  font-weight: 500;
  color: #303133;
}

.lot-address {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.spot-count {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  text-align: center;
}

.price-tag {
  display: flex;
  align-items: baseline;
}

.currency {
  font-size: 12px;
  color: #606266;
}

.price {
  font-size: 18px;
  font-weight: bold;
  color: #f56c6c;
}

.unit {
  font-size: 12px;
  color: #909399;
}

.active-parking-card,
.quick-actions-card,
.traffic-card {
  margin-bottom: 20px;
}

.active-parking-info {
  padding: 10px 0;
}

.parking-detail {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
}

.parking-detail .label {
  color: #909399;
  font-size: 14px;
}

.parking-detail .value {
  color: #303133;
  font-weight: 500;
}

.time-highlight {
  color: #409EFF;
}

.price-highlight {
  color: #f56c6c;
  font-size: 18px;
}

.exit-btn {
  width: 100%;
  margin-top: 10px;
}

.quick-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.action-btn {
  width: 100%;
  height: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.traffic-status {
  text-align: center;
  padding: 20px 0;
}

.traffic-status.smooth {
  color: #67C23A;
}

.traffic-status.slow {
  color: #E6A23C;
}

.traffic-status.congested,
.traffic-status.blocked {
  color: #F56C6C;
}

.status-text {
  font-size: 16px;
  font-weight: bold;
  margin-top: 8px;
}

.traffic-details {
  border-top: 1px solid #ebeef5;
  padding-top: 16px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
}

.detail-label {
  color: #909399;
}

.detail-value {
  font-weight: 500;
}

.estimated-price {
  font-size: 20px;
  font-weight: bold;
  color: #f56c6c;
}
</style>
