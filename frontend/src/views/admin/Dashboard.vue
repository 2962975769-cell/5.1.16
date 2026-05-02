<template>
  <div class="admin-dashboard">
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <span class="stat-title">总用户数</span>
            <el-icon :size="24" :color="'#409EFF'"><User /></el-icon>
          </div>
          <div class="stat-value">{{ overview?.users?.total || 0 }}</div>
          <div class="stat-footer">
            <span class="new-count">今日新增: {{ overview?.users?.today_new || 0 }}</span>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <span class="stat-title">进行中停车</span>
            <el-icon :size="24" :color="'#67C23A'"><Timer /></el-icon>
          </div>
          <div class="stat-value">{{ overview?.parking?.active || 0 }}</div>
          <div class="stat-footer">
            <span class="occupancy">
              占用率: {{ (overview?.parking?.occupancy_rate * 100).toFixed(1) }}%
            </span>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <span class="stat-title">今日营收</span>
            <el-icon :size="24" :color="'#E6A23C'"><Wallet /></el-icon>
          </div>
          <div class="stat-value revenue">¥{{ overview?.revenue?.today || 0 }}</div>
          <div class="stat-footer">
            <span class="week-revenue">本周: ¥{{ overview?.revenue?.last_7_days || 0 }}</span>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <span class="stat-title">活跃停车场</span>
            <el-icon :size="24" :color="'#F56C6C'"><OfficeBuilding /></el-icon>
          </div>
          <div class="stat-value">{{ overview?.parking_lots?.active || 0 }}</div>
          <div class="stat-footer">
            <span class="total-spots">总车位: {{ overview?.parking?.total_spots || 0 }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="16">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">营收趋势</span>
              <el-select v-model="chartPeriod" @change="fetchRevenueTrend" size="small" style="width: 120px">
                <el-option label="近7天" :value="7" />
                <el-option label="近30天" :value="30" />
              </el-select>
            </div>
          </template>
          
          <div class="chart-placeholder" v-if="revenueTrend.length > 0">
            <div class="chart-bars">
              <div 
                v-for="(item, index) in revenueTrend" 
                :key="index"
                class="bar-item"
              >
                <div class="bar-wrapper">
                  <div 
                    class="bar-value" 
                    :style="{ height: getBarHeight(item.revenue) + '%' }"
                  >
                    <div class="bar-label">¥{{ item.revenue }}</div>
                  </div>
                </div>
                <div class="bar-date">{{ formatDate(item.date) }}</div>
              </div>
            </div>
          </div>
          
          <el-empty v-else description="暂无数据" />
        </el-card>
      </el-col>
      
      <el-col :span="8">
        <el-card class="hourly-card">
          <template #header>
            <span class="card-title">时段停车分布</span>
          </template>
          
          <div class="hourly-list" v-if="hourlyPattern.length > 0">
            <div 
              v-for="item in hourlyPattern.slice(0, 6)" 
              :key="item.hour"
              class="hourly-item"
            >
              <div class="hour-info">
                <span class="hour">{{ item.hour }}:00</span>
                <el-tag v-if="item.is_peak" type="danger" size="small">高峰</el-tag>
              </div>
              <div class="hour-bar">
                <el-progress 
                  :percentage="getHourlyPercent(item.count)" 
                  :stroke-width="12"
                  :show-text="false"
                />
                <span class="count">{{ item.count }} 次</span>
              </div>
            </div>
          </div>
          
          <el-empty v-else description="暂无数据" />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="12">
        <el-card class="lots-card">
          <template #header>
            <span class="card-title">停车场运营情况</span>
          </template>
          
          <el-table :data="lotPerformance" v-loading="loading" size="small">
            <el-table-column prop="name" label="停车场" min-width="140">
              <template #default="scope">
                <div class="lot-info">
                  <div class="lot-name">{{ scope.row.name }}</div>
                  <div class="lot-spots">
                    车位: {{ scope.row.occupied_spots }}/{{ scope.row.total_spots }}
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="occupancy_rate" label="占用率" width="100">
              <template #default="scope">
                <el-progress 
                  :percentage="(scope.row.occupancy_rate * 100).toFixed(0)" 
                  :stroke-width="10"
                  :color="scope.row.occupancy_rate > 0.7 ? '#f56c6c' : '#67c23a'"
                />
              </template>
            </el-table-column>
            <el-table-column prop="parking_count" label="停车次数" width="80" />
            <el-table-column prop="revenue" label="营收" width="100">
              <template #default="scope">
                <span class="revenue-text">¥{{ scope.row.revenue }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
      
      <el-col :span="12">
        <el-card class="activity-card">
          <template #header>
            <span class="card-title">系统活动</span>
          </template>
          
          <el-timeline>
            <el-timeline-item
              v-for="(activity, index) in activities"
              :key="index"
              :timestamp="activity.time"
              placement="top"
            >
              <el-card :body-style="{ padding: '10px', marginBottom: '10px' }">
                <div class="activity-content">
                  <el-tag :type="activity.type" size="small">{{ activity.label }}</el-tag>
                  <span class="activity-text">{{ activity.text }}</span>
                </div>
              </el-card>
            </el-timeline-item>
          </el-timeline>
          
          <el-empty v-if="activities.length === 0" description="暂无活动" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { admin } from '@/api'
import dayjs from 'dayjs'

export default {
  name: 'AdminDashboard',
  
  setup() {
    const router = useRouter()
    
    const loading = ref(false)
    const chartPeriod = ref(7)
    
    const overview = ref(null)
    const revenueTrend = ref([])
    const hourlyPattern = ref([])
    const lotPerformance = ref([])
    const activities = ref([])
    
    const maxRevenue = computed(() => {
      if (revenueTrend.value.length === 0) return 1
      return Math.max(...revenueTrend.value.map(item => item.revenue), 1)
    })
    
    const maxHourlyCount = computed(() => {
      if (hourlyPattern.value.length === 0) return 1
      return Math.max(...hourlyPattern.value.map(item => item.count), 1)
    })
    
    const getBarHeight = (revenue) => {
      return maxRevenue.value > 0 ? (revenue / maxRevenue.value) * 80 : 0
    }
    
    const getHourlyPercent = (count) => {
      return maxHourlyCount.value > 0 ? (count / maxHourlyCount.value) * 100 : 0
    }
    
    const formatDate = (dateStr) => {
      return dayjs(dateStr).format('MM-DD')
    }
    
    const fetchOverview = async () => {
      try {
        const resp = await admin.dashboard.getOverview()
        overview.value = resp.data
      } catch (error) {
        console.error('Fetch overview error:', error)
      }
    }
    
    const fetchRevenueTrend = async () => {
      try {
        const resp = await admin.dashboard.getRevenueTrend({ days: chartPeriod.value })
        revenueTrend.value = resp.data.revenue_trend || []
      } catch (error) {
        console.error('Fetch revenue trend error:', error)
      }
    }
    
    const fetchHourlyPattern = async () => {
      try {
        const resp = await admin.dashboard.getHourlyPattern({ days: 7 })
        hourlyPattern.value = resp.data.hourly_pattern || []
      } catch (error) {
        console.error('Fetch hourly pattern error:', error)
      }
    }
    
    const fetchLotPerformance = async () => {
      try {
        const resp = await admin.dashboard.getLotPerformance({ days: 7 })
        lotPerformance.value = resp.data.lot_performance || []
      } catch (error) {
        console.error('Fetch lot performance error:', error)
      }
    }
    
    const generateMockActivities = () => {
      activities.value = [
        {
          time: dayjs().subtract(10, 'minute').format('HH:mm'),
          type: 'success',
          label: '新用户',
          text: '用户 testuser123 完成注册'
        },
        {
          time: dayjs().subtract(25, 'minute').format('HH:mm'),
          type: 'primary',
          label: '预约',
          text: '用户张三 预约了中心广场停车场'
        },
        {
          time: dayjs().subtract(1, 'hour').format('HH:mm'),
          type: 'warning',
          label: '高峰警告',
          text: '科技园区停车场占用率超过80%'
        },
        {
          time: dayjs().subtract(2, 'hour').format('HH:mm'),
          type: 'info',
          label: '支付',
          text: '用户李四 完成支付 ¥25.00'
        }
      ]
    }
    
    const fetchAllData = async () => {
      loading.value = true
      
      try {
        await Promise.all([
          fetchOverview(),
          fetchRevenueTrend(),
          fetchHourlyPattern(),
          fetchLotPerformance()
        ])
        generateMockActivities()
      } catch (error) {
        console.error('Fetch data error:', error)
        ElMessage.error('加载数据失败')
      } finally {
        loading.value = false
      }
    }
    
    onMounted(() => {
      fetchAllData()
    })
    
    return {
      loading,
      chartPeriod,
      overview,
      revenueTrend,
      hourlyPattern,
      lotPerformance,
      activities,
      maxRevenue,
      maxHourlyCount,
      getBarHeight,
      getHourlyPercent,
      formatDate,
      fetchRevenueTrend
    }
  }
}
</script>

<style scoped>
.admin-dashboard {
  padding: 0;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 12px;
}

.stat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.stat-title {
  font-size: 14px;
  color: #909399;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
}

.stat-value.revenue {
  color: #e6a23c;
}

.stat-footer {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
}

.stat-footer span {
  font-size: 12px;
  color: #909399;
}

.chart-card,
.hourly-card,
.lots-card,
.activity-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-weight: bold;
}

.chart-placeholder {
  height: 300px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 20px;
}

.chart-bars {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  width: 100%;
  height: 100%;
}

.bar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  max-width: 60px;
}

.bar-wrapper {
  height: 200px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.bar-value {
  width: 40px;
  background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
  border-radius: 4px 4px 0 0;
  position: relative;
  min-height: 4px;
  transition: height 0.3s ease;
}

.bar-label {
  position: absolute;
  top: -25px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  color: #606266;
  white-space: nowrap;
}

.bar-date {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
}

.hourly-list {
  padding: 10px 0;
}

.hourly-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.hour-info {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100px;
}

.hour {
  font-weight: 500;
  color: #303133;
}

.hour-bar {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
}

.count {
  font-size: 12px;
  color: #909399;
  min-width: 50px;
}

.lot-info {
  display: flex;
  flex-direction: column;
}

.lot-name {
  font-weight: 500;
  color: #303133;
}

.lot-spots {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.revenue-text {
  font-weight: bold;
  color: #e6a23c;
}

.activity-content {
  display: flex;
  align-items: center;
  gap: 10px;
}

.activity-text {
  font-size: 13px;
  color: #606266;
}
</style>
