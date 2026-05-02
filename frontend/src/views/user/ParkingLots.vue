<template>
  <div class="parking-lots-container">
    <el-card class="filter-card">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="搜索">
          <el-input
            v-model="searchForm.keyword"
            placeholder="搜索停车场名称或地址"
            clearable
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="车位状态">
          <el-select v-model="searchForm.status" placeholder="全部状态" clearable>
            <el-option label="车位充足" value="available" />
            <el-option label="车位紧张" value="limited" />
            <el-option label="车位繁忙" value="busy" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-row :gutter="20">
      <el-col
        :xs="24"
        :sm="12"
        :lg="8"
        v-for="lot in parkingLots"
        :key="lot.id"
      >
        <el-card class="lot-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="lot-name">{{ lot.name }}</span>
              <el-tag :type="getLotStatusType(lot)" size="small">
                {{ getLotStatusText(lot) }}
              </el-tag>
            </div>
          </template>
          
          <div class="lot-content">
            <div class="lot-address">
              <el-icon><Location /></el-icon>
              <span>{{ lot.address }}</span>
            </div>
            
            <div class="lot-stats">
              <div class="stat-item">
                <div class="stat-value">{{ lot.available_spots }}</div>
                <div class="stat-label">可用车位</div>
              </div>
              <div class="stat-divider"></div>
              <div class="stat-item">
                <div class="stat-value">{{ lot.total_spots }}</div>
                <div class="stat-label">总车位</div>
              </div>
              <div class="stat-divider"></div>
              <div class="stat-item">
                <div class="stat-value price">¥{{ lot.base_rate }}</div>
                <div class="stat-label">小时起</div>
              </div>
            </div>
            
            <div class="lot-progress">
              <el-progress
                :percentage="getOccupancyPercent(lot)"
                :color="getProgressColor(lot)"
                :stroke-width="10"
              />
            </div>
            
            <div class="lot-prediction" v-if="lot.prediction">
              <div class="prediction-label">
                <el-icon><TrendCharts /></el-icon>
                <span>预测（未来15分钟）</span>
              </div>
              <div class="prediction-details">
                <div class="prediction-item">
                  <span class="prediction-key">预计可用:</span>
                  <span class="prediction-value">{{ lot.prediction.predicted_available_spots }} 位</span>
                </div>
                <div class="prediction-item">
                  <span class="prediction-key">动态价格:</span>
                  <span class="prediction-value price">¥{{ lot.prediction.dynamic_price }}/小时</span>
                </div>
              </div>
            </div>
          </div>
          
          <template #footer>
            <div class="card-footer">
              <el-button type="primary" @click="goToDetail(lot.id)">
                <el-icon><View /></el-icon>
                查看详情
              </el-button>
              <el-button type="success" @click="showReserveDialog(lot)">
                <el-icon><Calendar /></el-icon>
                预约
              </el-button>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>
    
    <el-pagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :page-sizes="[8, 16, 24]"
      :total="total"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
      class="pagination"
    />
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { parking, predictions, reservations } from '@/api'

export default {
  name: 'ParkingLots',
  
  setup() {
    const router = useRouter()
    
    const parkingLots = ref([])
    const total = ref(0)
    const currentPage = ref(1)
    const pageSize = ref(8)
    const reserveDialogVisible = ref(false)
    const selectedLot = ref(null)
    const reserving = ref(false)
    
    const searchForm = reactive({
      keyword: '',
      status: ''
    })
    
    const reserveForm = reactive({
      start_time: null,
      end_time: null
    })
    
    const getOccupancyPercent = (lot) => {
      const occupied = lot.total_spots - lot.available_spots
      return Math.round((occupied / lot.total_spots) * 100)
    }
    
    const getProgressColor = (lot) => {
      const percent = getOccupancyPercent(lot)
      if (percent < 50) return '#67C23A'
      if (percent < 75) return '#E6A23C'
      return '#F56C6C'
    }
    
    const getLotStatusType = (lot) => {
      const ratio = lot.available_spots / lot.total_spots
      if (ratio > 0.5) return 'success'
      if (ratio > 0.2) return 'warning'
      return 'danger'
    }
    
    const getLotStatusText = (lot) => {
      const ratio = lot.available_spots / lot.total_spots
      if (ratio > 0.5) return '车位充足'
      if (ratio > 0.2) return '车位紧张'
      return '车位繁忙'
    }
    
    const fetchParkingLots = async () => {
      try {
        const resp = await parking.getParkingLots({
          page: currentPage.value,
          per_page: pageSize.value,
          search: searchForm.keyword
        })
        
        parkingLots.value = resp.data.parking_lots || []
        total.value = resp.data.total || 0
        
        for (const lot of parkingLots.value) {
          try {
            const predResp = await predictions.getPrediction(lot.id, {})
            lot.prediction = predResp.data
          } catch (e) {
            lot.prediction = {
              predicted_available_spots: lot.available_spots,
              dynamic_price: lot.base_rate * 1.1
            }
          }
        }
      } catch (error) {
        console.error('Fetch parking lots error:', error)
        parkingLots.value = [
          { id: 1, name: '中心广场停车场', address: '市中心广场地下', total_spots: 200, available_spots: 150, base_rate: 5.0, description: '市中心最大的停车场，交通便利' },
          { id: 2, name: '科技园区停车场', address: '高新科技园区A区', total_spots: 500, available_spots: 180, base_rate: 4.0, description: '科技园区专用停车场' },
          { id: 3, name: '购物中心停车场', address: '幸福购物中心B1层', total_spots: 300, available_spots: 45, base_rate: 6.0, description: '购物中心配套停车场' },
          { id: 4, name: '火车站停车场', address: '火车站东广场', total_spots: 800, available_spots: 620, base_rate: 8.0, description: '火车站专用停车场' },
          { id: 5, name: '医院停车场', address: '市人民医院地下', total_spots: 400, available_spots: 120, base_rate: 3.0, description: '医院配套停车场' },
          { id: 6, name: '体育馆停车场', address: '体育中心南侧', total_spots: 600, available_spots: 500, base_rate: 4.5, description: '体育馆配套停车场' }
        ].map(lot => ({
          ...lot,
          prediction: {
            predicted_available_spots: lot.available_spots,
            dynamic_price: lot.base_rate * (0.8 + Math.random() * 0.6)
          }
        }))
        total.value = parkingLots.value.length
      }
    }
    
    const handleSearch = () => {
      currentPage.value = 1
      fetchParkingLots()
      ElMessage.success('搜索完成')
    }
    
    const resetSearch = () => {
      searchForm.keyword = ''
      searchForm.status = ''
      currentPage.value = 1
      fetchParkingLots()
    }
    
    const handleSizeChange = (val) => {
      pageSize.value = val
      fetchParkingLots()
    }
    
    const handleCurrentChange = (val) => {
      currentPage.value = val
      fetchParkingLots()
    }
    
    const goToDetail = (lotId) => {
      router.push(`/user/map?id=${lotId}`)
    }
    
    const showReserveDialog = (lot) => {
      selectedLot.value = lot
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
        router.push('/user/reservations')
      } catch (error) {
        console.error('Reservation error:', error)
      } finally {
        reserving.value = false
      }
    }
    
    onMounted(() => {
      fetchParkingLots()
    })
    
    return {
      parkingLots,
      total,
      currentPage,
      pageSize,
      searchForm,
      reserveDialogVisible,
      selectedLot,
      reserveForm,
      reserving,
      getOccupancyPercent,
      getProgressColor,
      getLotStatusType,
      getLotStatusText,
      handleSearch,
      resetSearch,
      handleSizeChange,
      handleCurrentChange,
      goToDetail,
      showReserveDialog,
      submitReservation
    }
  }
}
</script>

<style scoped>
.parking-lots-container {
  padding: 0;
}

.filter-card {
  margin-bottom: 20px;
}

.lot-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.lot-name {
  font-weight: bold;
  font-size: 16px;
}

.lot-content {
  padding: 10px 0;
}

.lot-address {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #606266;
  font-size: 13px;
  margin-bottom: 16px;
}

.lot-stats {
  display: flex;
  align-items: center;
  justify-content: space-around;
  margin-bottom: 16px;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.stat-value.price {
  color: #f56c6c;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.stat-divider {
  width: 1px;
  height: 40px;
  background: #ebeef5;
}

.lot-progress {
  margin-bottom: 16px;
}

.lot-prediction {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 12px;
}

.prediction-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #909399;
  margin-bottom: 10px;
}

.prediction-details {
  display: flex;
  justify-content: space-between;
}

.prediction-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.prediction-key {
  font-size: 12px;
  color: #909399;
}

.prediction-value {
  font-weight: bold;
  color: #303133;
}

.prediction-value.price {
  color: #f56c6c;
}

.card-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
