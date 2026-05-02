<template>
  <div class="reservations-container">
    <el-card class="filter-card">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="预约状态">
          <el-select v-model="filterForm.status" placeholder="全部状态" clearable @change="handleFilterChange">
            <el-option label="待确认" value="pending" />
            <el-option label="已确认" value="confirmed" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchReservations">查询</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-table
      :data="reservations"
      v-loading="loading"
      style="width: 100%"
      empty-text="暂无预约记录"
    >
      <el-table-column prop="id" label="预约编号" width="120" />
      <el-table-column prop="parking_lot_id" label="停车场" min-width="200">
        <template #default="scope">
          <div class="lot-info">
            <el-icon :color="'#409EFF'"><OfficeBuilding /></el-icon>
            <span>{{ getLotName(scope.row) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="start_time" label="开始时间" width="180">
        <template #default="scope">
          {{ formatTime(scope.row.start_time) }}
        </template>
      </el-table-column>
      <el-table-column prop="end_time" label="结束时间" width="180">
        <template #default="scope">
          {{ formatTime(scope.row.end_time) }}
        </template>
      </el-table-column>
      <el-table-column prop="estimated_cost" label="预估费用" width="120">
        <template #default="scope">
          <span class="price">¥{{ scope.row.estimated_cost }}</span>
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
          <el-button
            v-if="scope.row.status === 'confirmed'"
            type="danger"
            size="small"
            @click="handleCancel(scope.row)"
          >
            取消预约
          </el-button>
          <span v-else>-</span>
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
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'

export default {
  name: 'Reservations',
  
  setup() {
    const store = useStore()
    
    const currentPage = ref(1)
    const pageSize = ref(10)
    
    const filterForm = reactive({
      status: ''
    })
    
    const reservations = computed(() => store.getters['reservation/reservations'])
    const total = computed(() => store.getters['reservation/totalReservations'])
    const loading = computed(() => store.getters['reservation/reservationLoading'])
    const parkingLots = computed(() => store.getters['parking/parkingLots'])
    
    const formatTime = (time) => {
      return time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-'
    }
    
    const getStatusType = (status) => {
      const map = {
        pending: 'warning',
        confirmed: 'success',
        cancelled: 'info'
      }
      return map[status] || 'info'
    }
    
    const getStatusText = (status) => {
      const map = {
        pending: '待确认',
        confirmed: '已确认',
        cancelled: '已取消'
      }
      return map[status] || '未知'
    }
    
    const getLotName = (row) => {
      if (row.parking_lot) {
        return row.parking_lot.name
      }
      const lot = parkingLots.value.find(l => l.id === row.parking_lot_id)
      return lot?.name || `停车场 #${row.parking_lot_id}`
    }
    
    const fetchReservations = async () => {
      await store.dispatch('reservation/fetchReservations', {
        page: currentPage.value,
        perPage: pageSize.value,
        status: filterForm.status || undefined
      })
    }
    
    const handleFilterChange = () => {
      currentPage.value = 1
    }
    
    const handleCancel = async (row) => {
      try {
        await ElMessageBox.confirm('确定要取消这个预约吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const result = await store.dispatch('reservation/cancelReservation', row.id)
        
        if (result.success) {
          ElMessage.success('预约已取消')
          fetchReservations()
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('Cancel reservation error:', error)
        }
      }
    }
    
    const handleSizeChange = (val) => {
      pageSize.value = val
      fetchReservations()
    }
    
    const handleCurrentChange = (val) => {
      currentPage.value = val
      fetchReservations()
    }
    
    onMounted(() => {
      fetchReservations()
    })
    
    return {
      loading,
      reservations,
      total,
      currentPage,
      pageSize,
      filterForm,
      formatTime,
      getStatusType,
      getStatusText,
      getLotName,
      fetchReservations,
      handleFilterChange,
      handleCancel,
      handleSizeChange,
      handleCurrentChange
    }
  }
}
</script>

<style scoped>
.reservations-container {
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

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
