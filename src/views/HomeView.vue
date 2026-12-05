<script setup>
import { ref } from 'vue';

import AuthCard from '../features/auth/components/AuthCard.vue';
import NeighborhoodMap from '../features/item/components/NeighborhoodMap.vue';

const mapProvider = ref('');
const showMapCredit = process.env.NODE_ENV === 'production';
const mapWindow = ref(null);
</script>

<template>
  <div class="landing">
    <RouterLink class="wordmark" to="/" aria-label="ReLoop ホーム">
      <img src="../assets/images/reloop-logo.webp" alt="ReLoop" width="720" height="240">
    </RouterLink>

    <section class="hero" aria-labelledby="landing-title">
      <div class="hero-content">
        <p class="tagline">捨てるより、つなげる。</p>
        <h1 id="landing-title">
          <span class="title-line"><span class="title-context">あなたの</span><span class="title-quote">「</span>いらない<span class="title-quote">」</span><span class="title-context">を、</span></span>
          <span class="title-line title-accent"><span class="title-context">誰かの</span><span class="title-quote">「</span>ほしい<span class="title-quote">」</span><span class="title-context">へ。</span></span>
        </h1>
        <p class="introduction">
          ReLoopは、不要になったアイテムを無償で譲ったり、物々交換したりできる地域型のWebアプリです。
        </p>
        <ul class="feature-list" aria-label="ReLoop の特徴">
          <li class="feature-gift">無償譲渡</li>
          <li class="feature-exchange">物々交換</li>
        </ul>
      </div>
    </section>

    <NeighborhoodMap :viewport="mapWindow" @provider-change="mapProvider = $event" />

    <div id="items" ref="mapWindow" class="map-window" tabindex="-1" aria-labelledby="map-title" />

    <aside class="account-area" aria-label="アカウント">
      <AuthCard />
    </aside>
  </div>

  <footer v-if="showMapCredit && mapProvider" class="map-credit" aria-label="地図データの出典">
    <template v-if="mapProvider === 'openfreemap'">
      © OpenMapTiles.org（CC BY 4.0） · © OpenStreetMap contributors（ODbL）
    </template>
    <a v-else href="https://maps.gsi.go.jp/development/ichiran.html">国土地理院</a>
  </footer>
</template>

<style scoped>
.landing {
  --logo-inset: max(clamp(10px, 1.3vw, 24px), env(safe-area-inset-top), env(safe-area-inset-left));
  --logo-height: clamp(43px, 3.75vw, 60px);
  --page-gutter: clamp(18px, 3vw, 64px);
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(290px, .99fr) minmax(0, 1.3fr) minmax(285px, .9fr);
  align-items: center;
  gap: clamp(14px, 2.2vw, 40px);
  min-height: 100vh;
  min-height: 100svh;
  padding: clamp(20px, 4vh, 58px) var(--page-gutter);
  background: #eef2e8;
}

.hero,
.account-area {
  position: relative;
  z-index: 2;
  min-width: 0;
}

.landing::before {
  position: absolute;
  z-index: 1;
  inset: 0 auto auto 0;
  width: max(43%, 415px);
  height: 95%;
  background: linear-gradient(135deg, #f8fbf463, #eef6ec30);
  -webkit-backdrop-filter: blur(5px);
  backdrop-filter: blur(5px);
  -webkit-mask-image: radial-gradient(ellipse 70% 80% at 30% 20%, #000 67%, transparent 100%);
  mask-image: radial-gradient(ellipse 70% 80% at 30% 20%, #000 67%, transparent 100%);
  pointer-events: none;
  content: '';
}

.hero-content {
  container-type: inline-size;
  width: 100%;
  max-width: 520px;
  padding: clamp(20px, 2.4vw, 44px);
}

.map-window {
  position: relative;
  z-index: 1;
  align-self: stretch;
  min-height: 445px;
  scroll-margin-top: 12px;
  pointer-events: none;
}

.wordmark {
  position: fixed;
  z-index: 5;
  top: var(--logo-inset);
  left: var(--logo-inset);
  width: clamp(138px, 12vw, 192px);
  height: var(--logo-height);
}

.wordmark img {
  position: absolute;
  top: 50%;
  left: 50%;
  display: block;
  width: 142%;
  max-width: none;
  height: auto;
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.tagline {
  margin: 0 0 10px;
  color: var(--reloop-green);
  font-size: .86rem;
  font-weight: 800;
  letter-spacing: .10em;
}

h1 {
  margin: 0;
  font-size: clamp(1.45rem, 10cqw, 3.25rem);
  font-weight: 850;
  line-height: 1.22;
  letter-spacing: .025em;
}

.title-line {
  display: block;
  white-space: nowrap;
}

.title-accent {
  margin-top: .12em;
  color: var(--reloop-green);
}

.title-context {
  font-size: .6em;
  font-weight: 650;
}

.title-quote {
  font-size: .8em;
  font-weight: 400;
}

.introduction {
  max-width: 37em;
  margin: 16px 0;
  color: var(--reloop-muted);
  font-size: .95rem;
  line-height: 1.9;
}

.feature-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.feature-list li {
  padding: 4px 11px;
  border: 1px solid;
  border-radius: 999px;
  font-size: .72rem;
  font-weight: 750;
}

.feature-gift {
  border-color: #c7dec9;
  background: #e3f1e4;
  color: #24563a;
}

.feature-exchange {
  border-color: #e6d3a8;
  background: #f6ecd5;
  color: #63461d;
}

.account-area {
  display: grid;
  justify-items: end;
  gap: 8px;
}

.map-credit {
  padding: 7px clamp(14px, 3vw, 48px);
  background: #f6f8f2;
  color: #40564a;
  font-size: .65rem;
  text-align: right;
}

.map-credit a {
  color: inherit;
  text-underline-offset: 2px;
}

@media (max-width: 920px) {
  .landing {
    --page-gutter: clamp(14px, 4vw, 35px);
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    padding-top: 78px;
  }

  .hero-content,
  .account-area {
    margin-inline: auto;
  }

  .landing::before {
    grid-row: 1 / 2;
    inset: -78px auto -24px calc(-1 * var(--page-gutter));
    width: 100%;
    max-width: 680px;
    height: auto;
  }

  .account-area {
    width: min(100%, 424px);
    justify-items: end;
  }

  .map-window {
    min-height: 395px;
  }
}
</style>
