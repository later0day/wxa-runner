import { defineStore } from 'pinia';
export const useCounter = defineStore('counter', { state: () => ({ total: 0 }) });
