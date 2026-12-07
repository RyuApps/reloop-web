<script setup>
/**
 * アイテム情報のアイコン
 */
defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: 16 },
});

const paths = {
  views:
    "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2",
  message: "M4 5h16v11H9l-5 4V5Zm4 4h8m-8 3h5",
  gift: "M4 11h16v10H4zM3 7h18v4H3zM12 7v14m0-14H8.5A2.5 2.5 0 1 1 11 4.5L12 7Zm0 0h3.5A2.5 2.5 0 1 0 13 4.5L12 7Z",
  fee: "M3 6h18v12H3zM9 9l3 3 3-3m-5 3h4m-4 3h4m-2-3v4",
  seller:
    "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2",

  condition:
    "M9 5H6a1 1 0 0 0-1 1v14h14V6a1 1 0 0 0-1-1h-3M9 4h6v3H9zM9 13l2 2 4-4",
  area: "M19 10.5c0 4.5-7 9.5-7 9.5s-7-5-7-9.5a7 7 0 1 1 14 0Z",
  handover: "M3 8h16m-4-4 4 4-4 4m6 4H5m4-4-4 4 4 4",
  shipping:
    "M3 17V5h12v12m0-8h4l2 3v5h-2m-4 0H8m-4 0H3m5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm11 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  category:
    "M3.5 4h7.2l9.4 9.4a1.6 1.6 0 0 1 0 2.3l-4.4 4.4a1.6 1.6 0 0 1-2.3 0L4 10.7V4Z",
};
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name]" />
    <circle v-if="name === 'area'" cx="12" cy="10" r="2.3" />
    <circle v-if="name === 'category'" cx="8" cy="8" r="1" />
  </svg>
</template>
