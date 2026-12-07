<script setup>
/**
 * 取引の流れの案内
 */
const handoverSteps = [
  { icon: "calendar", label: "日時・場所を相談" },
  { icon: "parcel", label: "アイテムを手渡す" },
];
const shippingSteps = [
  { icon: "postage", label: "送料の負担を決定" },
  { icon: "truck", label: "梱包して発送" },
  { icon: "receipt", label: "受け取りを確認" },
];
const approval = { icon: "approval", label: "申請を承認" };
const done = { icon: "check", label: "取引完了" };

const flows = [
  {
    id: "gift",
    title: "無償譲渡",
    description: "アイテムを無料で譲り合う",
    icon: "gift",
    start: { icon: "request", label: "譲渡を申し込む" },
    handover: handoverSteps,
    shipping: shippingSteps,
  },
  {
    id: "exchange",
    title: "物々交換",
    description: "アイテムを別のアイテムと交換する",
    icon: "exchange",
    start: { icon: "request", label: "交換品を申し込む" },
    handover: [handoverSteps[0], { icon: "exchange", label: "アイテムを交換" }],
    shipping: [
      shippingSteps[0],
      { icon: "truck", label: "双方が発送" },
      shippingSteps[2],
    ],
  },
].map(({ start, handover, shipping, ...flow }) => ({
  ...flow,
  lanes: [
    {
      id: "handover",
      title: "直接手渡し",
      icon: "pin",
      steps: [start, approval, ...handover, done],
    },
    {
      id: "shipping",
      title: "配送",
      icon: "truck",
      steps: [start, approval, ...shipping, done],
    },
  ],
}));

const icons = {
  gift: "M3 8h18v4H3zM5 12h14v9H5zM12 8v13M12 8H8a2.5 2.5 0 1 1 2.5-2.5L12 8Zm0 0h4a2.5 2.5 0 1 0-2.5-2.5L12 8Z",
  exchange: "M3 8h17l-4-4M21 16H4l4 4",
  request: "M3 10 21 3l-7 18-3-8-8-3Zm8 3L21 3",
  approval:
    "M9 4H6a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-3M9 3h6v4H9zM8.5 13l2.5 2.5 4.5-5",
  calendar:
    "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm3-2v4m8-4v4M4 10h16m-12 4h2m4 0h2m-8 3h2",
  postage:
    "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm13 3h1m-1 6h1M9 9l2 3 2-3m-4 3h4m-4 2h4m-2-2v4",
  receipt: "M7 8V7a5 5 0 0 1 10 0v1M5 8h14l1 12H4L5 8Zm4 6 2 2 4-4",
  pin: "M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0ZM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  parcel:
    "M8 3h10v9H8zM12 3v4m-10 8h4l3-2h6a1.5 1.5 0 0 1 0 3h-3m4-.5 3-2a1.5 1.5 0 0 1 2 2l-5 4H6m-4-5v6",
  truck:
    "M3 17V5h12v12m0-8h4l2 3v5h-2m-4 0H8m-4 0H3m5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm11 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  check: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-13 0 3 3 5-6",
};
</script>

<template>
  <section class="trade-flow" aria-labelledby="flow-title">
    <h2 id="flow-title">取引の流れ</h2>
    <p class="flow-intro">出品で指定された受け渡し方法に沿って進めます。</p>

    <section
      v-for="flow in flows"
      :key="flow.id"
      class="trade-group d-grid gap-2"
      :aria-labelledby="'flow-' + flow.id"
    >
      <header class="trade-type align-content-center">
        <svg
          viewBox="0 0 24 24"
          width="29"
          height="29"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path :d="icons[flow.icon]" />
        </svg>
        <div>
          <h3 :id="'flow-' + flow.id">{{ flow.title }}</h3>
          <p>{{ flow.description }}</p>
        </div>
      </header>

      <div class="lanes d-grid">
        <section
          v-for="lane in flow.lanes"
          :key="lane.id"
          class="lane"
          :aria-labelledby="flow.id + '-' + lane.id"
        >
          <h4 :id="flow.id + '-' + lane.id">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path :d="icons[lane.icon]" />
            </svg>
            {{ lane.title }}
          </h4>
          <ol class="steps">
            <li v-for="(step, index) in lane.steps" :key="step.label">
              <span
                v-if="index"
                class="step-arrow flex-shrink-0 text-center"
                aria-hidden="true"
              ></span>
              <span
                class="step"
                :class="{ finished: index === lane.steps.length - 1 }"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path :d="icons[step.icon]" />
                </svg>
                <strong>{{ step.label }}</strong>
              </span>
            </li>
          </ol>
        </section>
      </div>
    </section>
  </section>
</template>

<style scoped>
.trade-flow {
  margin-bottom: 16px;
  padding: clamp(14px, 2.5vw, 22px);
  border-radius: 16px;
  background: #fff;
}

h2,
h3,
h4,
p {
  margin: 0;
}

h2 {
  font-size: 1.2rem;
  font-weight: 750;
}

.flow-intro {
  margin: 5px 0 13px;
  color: var(--reloop-muted);
  font-size: 0.83rem;
}

.trade-group {
  grid-template-columns: minmax(112px, 0.8fr) minmax(0, 5fr);
  margin-top: 9px;
  padding: 7px;
  border-radius: 12px;
  background: #ecf3e9;
}

.trade-type {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 9px 6px;
  border-radius: 9px;
  background: #e1eedf;
  color: var(--reloop-green);
  text-align: center;
}

.trade-type h3 {
  font-size: 1rem;
  font-weight: 750;
}

.trade-type p {
  margin-top: 3px;
  color: var(--reloop-muted);
  font-size: 0.72rem;
}

.lanes {
  min-width: 0;
  gap: 6px;
}

.lane {
  min-width: 0;
  padding: 7px;
  border-radius: 9px;
  background: #fff;
}

.lane h4 {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 5px;
  padding: 3px 8px;
  border-radius: 99px;
  background: var(--reloop-green);
  color: #fff;
  font-size: 0.73rem;
  font-weight: 700;
}

.steps {
  display: flex;
  margin: 0;
  padding: 0;
  list-style: none;
}

.steps li {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
}

.step-arrow {
  width: 15px;
  color: var(--reloop-green);
  font-size: 0.77rem;
}

.step-arrow::before {
  content: "→";
}

.step {
  display: grid;
  min-width: 0;
  min-height: 61px;
  flex: 1;
  align-self: stretch;
  place-content: center;
  justify-items: center;
  gap: 3px;
  padding: 5px;
  border: 1px solid #dfe8df;
  border-radius: 7px;
  background: #f8faf7;
  color: var(--reloop-green);
  text-align: center;
}

.step strong {
  color: var(--reloop-ink);
  font-size: 0.72rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.step.finished {
  border-color: #ecd2a3;
  background: #fcf3e2;
  color: #895016;
}

.step.finished strong {
  color: inherit;
}

@media (max-width: 950px) {
  .trade-group {
    grid-template-columns: minmax(0, 1fr);
  }

  .trade-type {
    display: flex;
    align-items: center;
    gap: 9px;
    padding-inline: 9px;
    text-align: left;
  }
}

@media (max-width: 570px) {
  .steps {
    flex-direction: column;
  }

  .steps li {
    flex-direction: column;
    align-items: stretch;
  }

  .step {
    min-height: 35px;
    grid-auto-flow: column;
    align-items: center;
    gap: 6px;
  }

  .step-arrow {
    width: 100%;
    height: 15px;
  }

  .step-arrow::before {
    content: "↓";
  }
}
</style>
