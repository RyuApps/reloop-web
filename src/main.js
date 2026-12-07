/**
 * アプリケーションの初期化
 */
import { createApp } from 'vue';
import 'bootstrap/dist/css/bootstrap.min.css';

import App from './App.vue';
import router from './router';
import store from './stores';
import './styles/main.css';

createApp(App).use(router).use(store).mount('#app');
