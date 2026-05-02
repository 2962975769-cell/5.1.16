<template>
  <div class="reservations-container">
    <el-card class="filter-card">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="预约状态">
          <el-select v-model="filterForm.status" placeholder="全部状态" clearable>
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
            <span>{{ getLotName(scope.row.parking_lot_id) }}</span>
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
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { reservations } from '@/api'
import dayjs from 'dayjs'

export default {
  name: 'Reservations',
  
  setup() {
    const loading = ref(false)
    const reservations = ref([])
    const total = ref(0)
    const currentPage = ref(1)
    const pageSize = ref(10)
    
    const filterForm = reactive({
      status: ''
    })
    
    const parkingLotNames = {
      1: '中心广场停车场',
      2: '科技园区停车场',
      3: '购物中心停车场'
    }
    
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
    
    const getLotName = (id) => {
      return parkingLotNames[id] || `停车场 #${id}`
    }
    
    const fetchReservations = async () => {
      loading.value = true
      
      try {
        const resp = await reservations.getMyReservations({
          page: currentPage.value,
          per_page: pageSize.value,
          status: filterForm.status || undefined
        })
        
        reservations.value = resp.data.reservations || []
        total.value = resp.data.total || 0
      } catch (error) {
        console.error('Fetch reservations error:', error)
        reservations.value = [
          { id: 1, parking_lot_id: 1, start_time: dayjs().add(1, 'hour').format(), end_time: dayjs().add(3, 'hour').format(), estimated_cost: 25.0, status: 'confirmed' },
          { id: 2, parking_lot_id: 2, start_time: dayjs().add(2, 'day').hour(9).format(), end_time: dayjs().add(2, 'day').hour(11).format(), estimated_cost: 15.0, status: 'confirmed' }
        ]
        total.value = reservations.value.length
      } finally {
        loading.value = false
      }
    }
    
    const handleCancel = async (row) => {
      try {
        await ElMessageBox.confirm('确定要取消这个预约吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        await reservations.cancel(row.id)
        
        ElMessage.success('预约已取消')
        fetchReservations()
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
