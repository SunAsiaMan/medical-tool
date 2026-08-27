import axios from 'axios';
import { showToast } from 'vant';

const request = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
});

// Request interceptor: attach Bearer token from localStorage
request.interceptors.request.use((config) => {
  const token = localStorage.getItem('h5_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: extract .data from {code, message, data} envelope
request.interceptors.response.use(
  (response) => {
    const { code, message, data } = response.data;
    if (code === 200) {
      return data;
    }
    showToast(message || '请求失败');
    return Promise.reject(new Error(message || '请求失败'));
  },
  (error) => {
    const data = error.response?.data;
    if (data?.message) {
      showToast(data.message);
    } else {
      showToast(error.message || '网络错误');
    }
    return Promise.reject(error);
  },
);

export default request;
