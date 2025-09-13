<template>
    <v-card class="mx-auto mx-2" width="100%" variant="tonal" :color="timerIsRunning() ? 'success' : 'blue'" border flat>
    <v-list-item class="px-6" height="88">

      <template v-slot:title v-if="timerIsRunning()"> Running... </template>
      <template v-slot:title v-if="!timerIsRunning()"> Sequence complete </template>

      <template v-slot:append>
        <v-btn
          class="text-none"
          color="red"
          text="Reset"
          variant="outlined"
          prepend-icon="mdi-refresh"
          @click="resetTimer"
          slim
        ></v-btn>
        <v-btn
          v-if="timerInterval"
          class="text-none ml-2"
          color="orange"
          text="Pause"
          variant="outlined"
          prepend-icon="mdi-pause"
          @click="toggleTimer"
          slim
        ></v-btn>
        <v-btn
        v-else-if="secondsLeft > 0"
          class="text-none ml-2"
          color="green"
          text="Hervat"
          variant="outlined"
          prepend-icon="mdi-play"
          @click="toggleTimer"
          slim
        ></v-btn>
      </template>
    </v-list-item>

    <v-divider></v-divider>

    <v-card-text class="text-medium-emphasis pa-6">

      <div class="text-h4 font-weight-black mb-4">{{ displayTime }}</div>

      <v-progress-linear
        bg-color="surface-variant"
        class="mb-6"
        color="primary"
        height="10"
        :model-value="percentageComplete"
        rounded="pill"
        striped
      ></v-progress-linear>

      <div>Game started at {{ initialDate.toLocaleTimeString() }}</div>
    </v-card-text>
    </v-card>
  </template>

<script lang="ts" setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';

// Props om de starttijd en eventuele callbacks te definiëren
const props = defineProps({
  initialSeconds: {
    type: Number,
    required: true,
    validator: (value: number) => value >= 0,
  },
  initialDate: {
    type: Date,
    required: true,
  },
  onTick: {
    type: Function,
    default: () => {},
  },
  onComplete: {
    type: Function,
    default: () => {},
  },
  gameState: {
    type: String,
    required: true
  }
});

const secondsLeft = ref(props.initialSeconds);
const timerInterval = ref();

const timerIsRunning = () : boolean => {
    return secondsLeft.value > 0
}
const percentageComplete = computed(() : number => {
  return secondsLeft.value / props.initialSeconds * 100
})

// Berekent de resterende tijd in een leesbaar formaat (optioneel)
const displayTime = computed(() : string => {
  const minutes = Math.floor(secondsLeft.value / 60);
  const remainingSeconds = secondsLeft.value % 60;
  return `${minutes < 10 ? '0' : ''}${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
});

// Start de timer
const startTimer = () => {
  if (timerInterval.value) clearInterval(timerInterval.value); // Zorg dat er geen dubbele timers zijn

  timerInterval.value = setInterval(() => {
    if (secondsLeft.value > 0) {
      secondsLeft.value--;
      //percentgeComplete.value = 1 - (secondsLeft / this.initialSeconds)
      props.onTick(secondsLeft.value, percentageComplete.value, displayTime.value); // Roep de onTick callback aan
    } else {
      stopTimer();
      props.onComplete(); // Roep de onComplete callback aan
    }
  }, 1000); // Elke seconde
};

// Stop de timer
const stopTimer = () => {
  if (timerInterval.value) {
    clearInterval(timerInterval.value);
    timerInterval.value = null;
  }
};

// Start de timer wanneer de component gemount is
onMounted(() => {
  if(props.gameState != 'ready') {
    startTimer();
  }
});

// Zorg ervoor dat de timer wordt opgeruimd wanneer de component wordt vernietigd
onUnmounted(() => {
  stopTimer();
});

// Functie om de timer te pauzeren/hervatten (optioneel)
const toggleTimer = () => {
  if (timerInterval.value) {
    stopTimer();
  } else {
    startTimer();
  }
};

// Functie om de timer te resetten (optioneel)
const resetTimer = () => {
  stopTimer();
  secondsLeft.value = props.initialSeconds;
  startTimer();
};
</script>
