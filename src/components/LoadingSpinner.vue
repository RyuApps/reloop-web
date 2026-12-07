<!-- 読み込みインジケーター -->
<template>
  <span
    class="loading-spinner d-inline-block flex-shrink-0 rounded-circle"
    aria-hidden="true"
  />
</template>

<style scoped>
@property --reloop-spinner-sweep {
  syntax: "<angle>";
  inherits: false;
  initial-value: 115deg;
}

.loading-spinner {
  --reloop-spinner-sweep: 115deg;
  width: 1.35em;
  height: 1.35em;
  background: conic-gradient(
    currentColor 0 var(--reloop-spinner-sweep),
    transparent var(--reloop-spinner-sweep) 180deg,
    #f58220 180deg calc(365deg - var(--reloop-spinner-sweep)),
    transparent calc(365deg - var(--reloop-spinner-sweep)) 360deg
  );
  mask: radial-gradient(
    farthest-side,
    transparent calc(100% - 0.15em),
    #000 calc(100% - 0.14em)
  );
  animation: spin 0.95s linear infinite,
    sweep 1.25s ease-in-out infinite alternate;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes sweep {
  from {
    --reloop-spinner-sweep: 62deg;
  }
  to {
    --reloop-spinner-sweep: 142deg;
  }
}

@media (prefers-reduced-motion: reduce) {
  .loading-spinner {
    animation: none;
  }
}
</style>
