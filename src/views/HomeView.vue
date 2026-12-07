<script setup>
/**
 * 公開ホーム画面
 */
import { ref } from "vue";

import AuthCard from "../features/auth/components/AuthCard.vue";
import NeighborhoodMap from "../features/item/map/NeighborhoodMap.vue";

const mapProvider = ref("");
const mapReady = ref(false);
const showMapCredit = process.env.NODE_ENV === "production";
const mapWindow = ref(null);
</script>

<template>
  <div
    class="landing position-relative d-grid align-items-center"
    :class="{ 'landing-map-ready': mapReady }"
  >
    <RouterLink
      class="wordmark position-fixed"
      to="/"
      aria-label="ReLoop ホーム"
    >
      <img
        class="position-absolute top-50 start-50 translate-middle d-block h-auto pe-none"
        src="../assets/images/reloop-logo.webp"
        alt="ReLoop"
        width="720"
        height="240"
      />
    </RouterLink>

    <section class="hero position-relative" aria-labelledby="landing-title">
      <div class="hero-content w-100">
        <p class="tagline">捨てるより、つなげる。</p>
        <h1 class="m-0" id="landing-title">
          <span class="d-block text-nowrap">
            <span class="title-context">あなたの</span>
            <span class="title-quote fw-normal">「</span>いらない<span
              class="title-quote fw-normal"
              >」</span
            >
            <span class="title-context">を、</span>
          </span>
          <span class="title-accent d-block text-nowrap">
            <span class="title-context">誰かの</span>
            <span class="title-quote fw-normal">「</span>ほしい<span
              class="title-quote fw-normal"
              >」</span
            >
            <span class="title-context">へ。</span>
          </span>
        </h1>
        <p class="introduction my-3">
          ReLoopは、不要になったアイテムを無償で譲ったり、物々交換したりできる地域型のWebアプリです。
        </p>
        <ul
          class="feature-list d-flex flex-wrap list-unstyled m-0"
          aria-label="ReLoop の特徴"
        >
          <li class="feature-gift rounded-pill">無償譲渡</li>
          <li class="feature-exchange rounded-pill">物々交換</li>
        </ul>
      </div>
    </section>

    <NeighborhoodMap
      class="landing-map"
      :viewport="mapWindow"
      @provider-change="mapProvider = $event"
      @ready="mapReady = true"
    />

    <div
      id="items"
      ref="mapWindow"
      class="map-window position-relative align-self-stretch pe-none"
      tabindex="-1"
      aria-label="近くのアイテム例"
    />

    <aside
      class="account-area position-relative d-grid gap-2"
      aria-label="アカウント"
    >
      <AuthCard />
    </aside>
  </div>

  <footer
    v-if="showMapCredit && mapProvider"
    class="map-credit text-end"
    aria-label="地図データの出典"
  >
    <template v-if="mapProvider === 'openfreemap'">
      © OpenMapTiles.org（CC BY 4.0） · © OpenStreetMap contributors（ODbL）
    </template>
    <a v-else href="https://maps.gsi.go.jp/development/ichiran.html"
      >国土地理院</a
    >
  </footer>
</template>

<style scoped>
@property --reloop-map-reveal-radius {
  syntax: "<percentage>";
  inherits: false;
  initial-value: -8%;
}

.landing {
  --logo-inset: max(
    clamp(10px, 1.3vw, 24px),
    env(safe-area-inset-top),
    env(safe-area-inset-left)
  );
  --logo-height: clamp(43px, 3.75vw, 60px);
  --page-gutter: clamp(18px, 3vw, 64px);
  --map-haze: linear-gradient(135deg, #f8fbf463, #eef6ec30);
  --map-haze-blur: blur(5px);
  isolation: isolate;
  grid-template-columns: minmax(290px, 0.99fr) minmax(0, 1.3fr) minmax(
      285px,
      0.9fr
    );
  gap: clamp(14px, 2.2vw, 40px);
  min-height: 100vh;
  min-height: 100svh;
  padding: clamp(20px, 4vh, 58px) var(--page-gutter);
  background: #eef2e8;
}

.hero,
.account-area {
  min-width: 0;
}

.hero {
  z-index: 2;
}

.account-area {
  z-index: 3;
}

.landing-map {
  z-index: 0;
}

.landing::before {
  position: absolute;
  z-index: 1;
  inset: 0 auto auto 0;
  width: max(43%, 415px);
  height: 95%;
  background: var(--map-haze);
  -webkit-backdrop-filter: var(--map-haze-blur);
  backdrop-filter: var(--map-haze-blur);
  -webkit-mask-image: radial-gradient(
    ellipse 70% 80% at 30% 20%,
    #000 67%,
    transparent 100%
  );
  mask-image: radial-gradient(
    ellipse 70% 80% at 30% 20%,
    #000 67%,
    transparent 100%
  );
  pointer-events: none;
  content: "";
}

.landing::after {
  position: absolute;
  z-index: 1;
  inset: 0;
  background: var(--map-haze);
  -webkit-backdrop-filter: var(--map-haze-blur);
  backdrop-filter: var(--map-haze-blur);
  pointer-events: none;
  content: "";
}

.landing-map-ready::after {
  animation: reveal-map 5s ease-in-out both;
}

@keyframes reveal-map {
  from {
    clip-path: polygon(0 0, 0 0, 100% 0, 100% 100%, 0 100%);
  }

  50% {
    clip-path: polygon(0 100%, 100% 0, 100% 0, 100% 100%, 0 100%);
  }

  to {
    clip-path: polygon(100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%);
    visibility: hidden;
  }
}

@supports (mask-position: right bottom) or (-webkit-mask-position: right bottom) {
  .landing::after {
    --reloop-map-reveal-radius: -8%;
    -webkit-mask-image: radial-gradient(
      ellipse 90% 150% at left top,
      transparent calc(var(--reloop-map-reveal-radius) - 7%),
      #000 calc(var(--reloop-map-reveal-radius) + 7%)
    );
    mask-image: radial-gradient(
      ellipse 90% 150% at left top,
      transparent calc(var(--reloop-map-reveal-radius) - 7%),
      #000 calc(var(--reloop-map-reveal-radius) + 7%)
    );
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
  }

  @keyframes reveal-map {
    from {
      --reloop-map-reveal-radius: -8%;
    }

    to {
      --reloop-map-reveal-radius: 140%;
      visibility: hidden;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .landing-map-ready::after {
    animation: none;
    visibility: hidden;
  }
}

.hero-content {
  container-type: inline-size;
  max-width: 520px;
  padding: clamp(20px, 2.4vw, 44px);
}

.map-window {
  z-index: 1;
  min-height: 445px;
  scroll-margin-top: 12px;
}

.wordmark {
  z-index: 5;
  top: var(--logo-inset);
  left: var(--logo-inset);
  width: clamp(138px, 12vw, 192px);
  height: var(--logo-height);
}

.wordmark img {
  width: 142%;
  max-width: none;
}

.tagline {
  margin: 0 0 10px;
  color: var(--reloop-green);
  font-size: 0.86rem;
  font-weight: 800;
  letter-spacing: 0.1em;
}

h1 {
  font-size: clamp(1.45rem, 10cqw, 3.25rem);
  font-weight: 850;
  line-height: 1.22;
  letter-spacing: 0.025em;
}

.title-accent {
  margin-top: 0.12em;
  color: var(--reloop-green);
}

.title-context {
  font-size: 0.6em;
  font-weight: 650;
}

.title-quote {
  font-size: 0.8em;
}

.introduction {
  max-width: 37em;
  color: var(--reloop-muted);
  font-size: 0.95rem;
  line-height: 1.9;
}

.feature-list {
  gap: 6px;
}

.feature-list li {
  padding: 4px 11px;
  border: 1px solid;
  font-size: 0.72rem;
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
  justify-items: end;
}

.map-credit {
  padding: 7px clamp(14px, 3vw, 48px);
  background: #f6f8f2;
  color: #40564a;
  font-size: 0.65rem;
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
