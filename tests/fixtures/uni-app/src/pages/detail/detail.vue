<template>
  <view><text id="id">id={{ id }}</text><view id="global">pinia={{ counter.total }}</view></view>
</template>
<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useCounter } from '../../store';
const id = ref('');
const counter = useCounter();
onLoad(query => { id.value = query.id; });
</script>
