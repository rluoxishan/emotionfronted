<template>
  <el-calendar v-model="value"/>
</template>

<script setup lang="ts" name="systemSysSchedule">
const value = ref(new Date())
</script>
<style>
.el-calendar-table .el-calendar-day{
  height: 40px;
}

.el-calendar-table td.is-today .el-calendar-day {
  background: linear-gradient(135deg, #ffd68b 0%, #ffb85c 100%);
  color: #7a3b00;
  border-radius: 10px;
  font-weight: 700;
  box-shadow: 0 6px 16px rgba(255, 184, 92, 0.28);
}

.el-calendar-table td.is-today .el-calendar-day:hover {
  background: linear-gradient(135deg, #ffca72 0%, #ffad49 100%);
}
</style>
