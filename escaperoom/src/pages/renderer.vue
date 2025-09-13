<template>
  <v-row class="bg-theme fill-height width-100 text-align-center" justify="center" align="center">
    <h1>{{ timeLeft }}</h1>
  </v-row>
  <v-snackbar-queue v-model="eventsQueue" color="primary" :timeout="1000"></v-snackbar-queue>
</template>

<style>
.bg-theme {
  background-image: url('@/assets/background.png');
  background-size: cover;
  background-position: center;
}

.bg-theme::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  /* Dark gradient overlay */
  background: radial-gradient(
    circle at center,
    rgba(0, 0, 0, 0) 0%,
    rgba(0, 0, 0, 0.4) 50%,
    rgba(0, 0, 0, 1) 100%
  );
  /* Apply blur to the background *behind* this pseudo-element */
  /* This will blur the edges, but the center will also be affected if the gradient is fully transparent */
  z-index: 1;
}

.bg-theme > * {
  position: relative;
  z-index: 2;
}
</style>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { type ControllerEvent, type GameEvent, type GameTickUpdate } from '@/types/ControllerEvent'
import { v4 as uuidv4 } from 'uuid';
import mp3_fx_alarm from '@/assets/alarm.mp3'

const gameState: Ref<'ready' | 'running' | ' paused' | 'completed' | null> = ref('ready'); // Correcte type-declaratie
const timeLeft : Ref<string> = ref('Wachten tot spel begint...');
const receivedMessage : Ref<ControllerEvent | null> = ref(null);
const refid : Ref<string> = ref('');
const eventsQueue: Ref<string[]> = ref([]);

const AssetVault = {
  audio: {
    effect_alarm: new Audio(mp3_fx_alarm)
  }
}

const sendMessageToParent = (type: string, refid: string,) => {
  // Stuur een bericht naar het parent venster
  if (window.opener) {
    window.opener.postMessage({ type: 'response', payload: { type: type, refid: refid } }, window.location.origin);
  }
};

onMounted(() => {

  refid.value = uuidv4();
  sendMessageToParent('CREATE_WINDOW', refid.value);

  AssetVault.audio["effect_alarm"].play()


  window.addEventListener('message', (event) => {
    // Verwerk het bericht van de parent
    if (event.origin !== window.location.origin) {
      return;
    }
    let payload : ControllerEvent = event.data.payload;
    
    if(payload.type == 'GameEvent') {
      let ge = payload.message as GameEvent;
      eventsQueue.value.push(ge.type);
    }

    if(payload.type == 'GameEvent') {
      let ge = payload.message as GameEvent;
      eventsQueue.value.push(ge.type);
    }

    if(payload.type == 'GameTickUpdate') {
      let gtu = payload.message as GameTickUpdate;
      timeLeft.value = gtu.time;
    }
  });
});

onBeforeUnmount(() => {
  sendMessageToParent('KILL_WINDOW', refid.value);
})
</script>