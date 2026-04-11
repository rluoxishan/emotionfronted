<template>
	<Index :key="route.path" />
</template>
<script setup lang="ts" name="customUserTeacher">
import { useRoute } from 'vue-router';
import Index from './index.vue';
const route = useRoute();
</script>
