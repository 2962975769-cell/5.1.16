<template>
  <div class="parking-history-container">
    <el-card class="filter-card">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="停车状态">
          <el-select v-model="filterForm.status" placeholder="全部状态" clearable @change="handleFilterChange">
            <el-option label="进行中" value="active" />
            <el-option label="已完成" value="completed" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchHistory">查询</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-table
      :data="records"
      v-loading="loading"
      style="width: 100%"
      empty-text="暂无停车记录"
    >
      <el-table-column prop="id" label="记录编号" width="100" />
      <el-table-column prop="parking_lot_id" label="停车场" min-width="200">
        <template #default="scope">
          <div class="lot-info">
            <el-icon :color="'#409EFF'"><OfficeBuilding /></el-icon>
            <span>{{ getLotName(scope.row) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="entry_time" label="入场时间" width="180">
        <template #default="scope">
          {{ formatTime(scope.row.entry_time) }}
        </template>
      </el-table-column>
      <el-table-column prop="exit_time" label="出场时间" width="180">
        <template #default="scope">
          {{ scope.row.exit_time ? formatTime(scope.row.exit_time) : '-' }}
        </template>
      </el-table-column>
      <el-table-column prop="duration" label="停车时长" width="120">
        <template #default="scope">
          <span v-if="scope.row.duration">
            {{ Math.floor(scope.row.duration / 60) }}小时{{ scope.row.duration % 60 }}分钟
          </span>
          <span v-else>进行中</span>
        </template>
      </el-table-column>
      <el-table-column prop="total_cost" label="费用" width="100">
        <template #default="scope">
          <span v-if="scope.row.total_cost !== null" class="price">
            ¥{{ scope.row.total_cost }}
          </span>
          <span v-else class="calculating">计算中</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100">
        <template #default="scope">
          <el-tag :type="getStatusType(scope.row.status)" size="small">
            {{ getStatusText(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="scope">
          <template v-if="scope.row.status === 'active'">
            <el-button type="danger" size="small" @click="handleExit(scope.row)">
              结束停车
            </el-button>
          </template>
          <template v-else>
            <el-button type="primary" link size="small" @click="viewDetail(scope.row)">
              查看详情
            </el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :page-sizes="[10, 20, 50]"
      :total="total"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
      class="pagination"
    />

    <el-dialog
      v-model="detailVisible"
      title="停车详情"
      width="500px"
    >
      <el-descriptions :column="1" border>
        <el-descriptions-item label="记录编号">{{ currentRecord?.id }}</el-descriptions-item>
        <el-descriptions-item label="停车场">{{ getLotName(currentRecord) }}</el-descriptions-item>
        <el-descriptions-item label="入场时间">{{ formatTime(currentRecord?.entry_time) }}</el-descriptions-item>
        <el-descriptions-item label="出场时间">{{ currentRecord?.exit_time ? formatTime(currentRecord?.exit_time) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="停车时长">
          <span v-if="currentRecord?.duration">
            {{ Math.floor(currentRecord.duration / 60) }}小时{{ currentRecord.duration % 60 }}分钟
          </span>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="费用">
          <span v-if="currentRecord?.total_cost !== null" class="price">
            ¥{{ currentRecord.total_cost }}
          </span>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(currentRecord?.status)" size="small">
            {{ getStatusText(currentRecord?.status) }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'

export default {
  name: 'ParkingHistory',
  
  setup() {
    const store = useStore()
    
    const currentPage = ref(1)
    const pageSize = ref(10)
    const detailVisible = ref(false)
    const currentRecord = ref(null)
    
    const filterForm = reactive({
      status: ''
    })
    
    const records = computed(() => store.getters['parking/parkingHistory'])
    const total = computed(() => store.getters['parking/totalHistory'])
    const loading = computed(() => store.getters['parking/parkingLoading'])
    const parkingLots = computed(() => store.getters['parking/parkingLots'])
    
    const formatTime = (time) => {
      return time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-'
    }
    
    const getStatusType = (status) => {
      return status === 'active' ? 'warning' : 'success'
    }
    
    const getStatusText = (status) => {
      return status === 'active' ? '进行中' : '已完成'
    }
    
    const getLotName = (row) => {
      if (!row) return '-'
      if (row.parking_lot) {
        return row.parking_lot.name
      }
      const lot = parkingLots.value.find(l => l.id === row.parking_lot_id)
      return lot?.name || `停车场 #${row.parking_lot_id}`
    }
    
    const fetchHistory = async () => {
      await store.dispatch('parking/fetchParkingHistory', {
        page: currentPage.value,
        perPage: pageSize.value,
        status: filterForm.status || undefined
      })
    }
    
    const handleFilterChange = () => {
      currentPage.value = 1
    }
    
    const handleExit = async (row) => {
      try {
        await ElMessageBox.confirm('确定要结束本次停车吗？费用将自动计算。', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const result = await store.dispatch('parking/exitParking', row.id)
        
        if (result.success) {
          ElMessage.success('停车已结束')
          
          if (result.data?.record?.total_cost) {
            try {
              await ElMessageBox.confirm(
                `停车费用：¥${result.data.record.total_cost}，是否立即支付？`,
                '支付提示',
                {
                  confirmButtonText: '立即支付',
                  cancelButtonText: '稍后支付',
                  type: 'info'
                }
              )
              
              const paymentResult = await store.dispatch('payment/processRecord', {
                recordId: row.id
              })
              
              if (paymentResult.success) {
                ElMessage.success('支付成功')
              }
            } catch (error) {
              if (error !== 'cancel') {
                console.error('Payment error:', error)
              }
            }
          }
          
          fetchHistory()
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('Exit parking error:', error)
        }
      }
    }
    
    const viewDetail = (row) => {
      currentRecord.value = row
      detailVisible.value = true
    }
    
    const handleSizeChange = (val) => {
      pageSize.value = val
      fetchHistory()
    }
    
    const handleCurrentChange = (val) => {
      currentPage.value = val
      fetchHistory()
    }
    
    onMounted(() => {
      fetchHistory()
    })
    
    return {
      loading,
      records,
      total,
      currentPage,
      pageSize,
      filterForm,
      detailVisible,
      currentRecord,
      formatTime,
      getStatusType,
      getStatusText,
      getLotName,
      fetchHistory,
      handleFilterChange,
      handleExit,
      viewDetail,
      handleSizeChange,
      handleCurrentChange
    }
  }
}
</script>

<style scoped>
.parking-history-container {
  padding: 0;
}

.filter-card {
  margin-bottom: 20px;
}

.lot-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.price {
  color: #f56c6c;
  font-weight: bold;
}

.calculating {
  color: #e6a23c;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
