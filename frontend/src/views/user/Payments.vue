<template>
  <div class="payments-container">
    <el-card class="unpaid-card" v-if="unpaidRecords.length > 0">
      <template #header>
        <div class="card-header">
          <span class="card-title">
            <el-icon><Warning /></el-icon>
            待支付订单
          </span>
          <el-tag type="danger" size="small">{{ unpaidRecords.length }} 笔</el-tag>
        </div>
      </template>
      
      <el-table :data="unpaidRecords" style="width: 100%">
        <el-table-column prop="id" label="订单编号" width="120" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="scope">
            <el-tag type="info" size="small">{{ scope.row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="parking_lot_id" label="停车场" min-width="200">
          <template #default="scope">
            {{ getLotName(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column prop="time" label="时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.time) }}
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="金额" width="120">
          <template #default="scope">
            <span class="price">¥{{ scope.row.amount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="scope">
            <el-button type="primary" size="small" @click="handlePay(scope.row)">
              立即支付
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card class="history-card">
      <template #header>
        <span class="card-title">
          <el-icon><List /></el-icon>
          支付记录
        </span>
      </template>
      
      <el-table
        :data="paymentHistory"
        v-loading="loading"
        style="width: 100%"
        empty-text="暂无支付记录"
      >
        <el-table-column prop="id" label="支付编号" width="120" />
        <el-table-column prop="transaction_id" label="交易号" min-width="180" />
        <el-table-column prop="payment_method" label="支付方式" width="120">
          <template #default="scope">
            <el-tag size="small">{{ getPaymentMethodText(scope.row.payment_method) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="scope">
            <span class="price">¥{{ scope.row.amount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'completed' ? 'success' : 'warning'" size="small">
              {{ scope.row.status === 'completed' ? '支付成功' : '处理中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="payment_time" label="支付时间" width="180">
          <template #default="scope">
            {{ scope.row.payment_time ? formatTime(scope.row.payment_time) : '-' }}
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
    </el-card>

    <el-dialog
      v-model="payDialogVisible"
      title="支付确认"
      width="400px"
    >
      <el-descriptions :column="1" border>
        <el-descriptions-item label="订单类型">{{ currentPayment?.type }}</el-descriptions-item>
        <el-descriptions-item label="停车场">{{ getLotName(currentPayment) }}</el-descriptions-item>
        <el-descriptions-item label="支付金额">
          <span class="total-price">¥{{ currentPayment?.amount }}</span>
        </el-descriptions-item>
      </el-descriptions>
      
      <div class="payment-methods" style="margin-top: 20px">
        <div class="method-label">选择支付方式</div>
        <el-radio-group v-model="paymentMethod">
          <el-radio label="wechat">
            <el-icon :size="20" :color="'#07C160'"><ChatDotRound /></el-icon>
            微信支付
          </el-radio>
          <el-radio label="alipay" style="margin-left: 20px">
            <el-icon :size="20" :color="'#1677FF'"><CreditCard /></el-icon>
            支付宝
          </el-radio>
        </el-radio-group>
      </div>
      
      <template #footer>
        <el-button @click="payDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPayment" :loading="paying">
          确认支付
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

export default {
  name: 'Payments',
  
  setup() {
    const store = useStore()
    
    const paying = ref(false)
    const currentPage = ref(1)
    const pageSize = ref(10)
    const payDialogVisible = ref(false)
    const currentPayment = ref(null)
    const paymentMethod = ref('wechat')
    
    const paymentHistory = computed(() => store.getters['payment/paymentHistory'])
    const total = computed(() => store.getters['payment/totalPayments'])
    const loading = computed(() => store.getters['payment/paymentLoading'])
    const unpaidData = computed(() => store.getters['payment/unpaidOrders'])
    const parkingLots = computed(() => store.getters['parking/parkingLots'])
    
    const unpaidRecords = computed(() => {
      const records = []
      const data = unpaidData.value
      
      if (data?.unpaid_parking_records) {
        data.unpaid_parking_records.forEach(record => {
          records.push({
            id: record.id,
            type: '停车费',
            parking_lot_id: record.parking_lot_id,
            parking_lot: record.parking_lot,
            time: record.exit_time || record.entry_time,
            amount: record.total_cost
          })
        })
      }
      
      if (data?.unpaid_reservations) {
        data.unpaid_reservations.forEach(record => {
          records.push({
            id: record.id,
            type: '预约费',
            parking_lot_id: record.parking_lot_id,
            parking_lot: record.parking_lot,
            time: record.reservation_time || record.start_time,
            amount: record.estimated_cost
          })
        })
      }
      
      return records
    })
    
    const formatTime = (time) => {
      return time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-'
    }
    
    const getLotName = (row) => {
      if (!row) return '-'
      if (row.parking_lot) {
        return row.parking_lot.name
      }
      const lot = parkingLots.value.find(l => l.id === row.parking_lot_id)
      return lot?.name || `停车场 #${row.parking_lot_id}`
    }
    
    const getPaymentMethodText = (method) => {
      const map = {
        wechat: '微信支付',
        alipay: '支付宝',
        balance: '余额支付'
      }
      return map[method] || '在线支付'
    }
    
    const fetchPayments = async () => {
      await Promise.all([
        store.dispatch('payment/fetchPaymentHistory', {
          page: currentPage.value,
          perPage: pageSize.value
        }),
        store.dispatch('payment/fetchUnpaidOrders')
      ])
    }
    
    const handlePay = (row) => {
      currentPayment.value = row
      payDialogVisible.value = true
    }
    
    const submitPayment = async () => {
      paying.value = true
      
      const params = {
        amount: currentPayment.value.amount,
        paymentMethod: paymentMethod.value
      }
      
      if (currentPayment.value.type === '停车费') {
        params.parkingRecordId = currentPayment.value.id
      } else if (currentPayment.value.type === '预约费') {
        params.reservationId = currentPayment.value.id
      }
      
      const result = await store.dispatch('payment/createPayment', params)
      
      paying.value = false
      
      if (result.success) {
        ElMessage.success('支付成功')
        payDialogVisible.value = false
        fetchPayments()
      }
    }
    
    const handleSizeChange = (val) => {
      pageSize.value = val
      fetchPayments()
    }
    
    const handleCurrentChange = (val) => {
      currentPage.value = val
      fetchPayments()
    }
    
    onMounted(() => {
      fetchPayments()
    })
    
    return {
      loading,
      paying,
      paymentHistory,
      unpaidRecords,
      total,
      currentPage,
      pageSize,
      payDialogVisible,
      currentPayment,
      paymentMethod,
      formatTime,
      getLotName,
      getPaymentMethodText,
      handlePay,
      submitPayment,
      handleSizeChange,
      handleCurrentChange
    }
  }
}
</script>

<style scoped>
.payments-container {
  padding: 0;
}

.unpaid-card,
.history-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.price {
  color: #f56c6c;
  font-weight: bold;
}

.total-price {
  color: #f56c6c;
  font-size: 24px;
  font-weight: bold;
}

.method-label {
  margin-bottom: 12px;
  font-weight: 500;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
