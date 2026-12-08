<template>
  <view class="card">
    <text id="title">真实 uni-app Vue 3</text>
    <view id="count">count={{ count }}</view>
    <view id="global">pinia={{ counter.total }}</view>
    <view id="token">{{ token }}</view>
    <button id="add" @click="add">+1</button>
    <button id="detail" @click="detail">详情</button>
    <button id="order" @click="order">提交订单</button>
    <view id="result">{{ result }}</view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { useCounter } from '../../store';
const count = ref(0);
const result = ref('');
const counter = useCounter();
const token = uni.getStorageSync('token');
function add() { count.value += 1; counter.total += 1; }
function detail() { uni.navigateTo({ url: '/pages/detail/detail?id=42' }); }
function order() {
  uni.request({
    url: 'https://example.invalid/api/orders', method: 'POST',
    data: { skuId: 1, count: count.value },
    success: res => { result.value = '提交成功：' + res.data.id; },
    fail: err => { result.value = err.errMsg; }
  });
}
</script>
