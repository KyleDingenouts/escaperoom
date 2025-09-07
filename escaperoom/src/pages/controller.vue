<template>
  <v-layout style="height: 50px">
      <v-system-bar color="indigo-darken-2">
        <v-icon class="ms-2" icon="mdi-dock-window"></v-icon>

        <span class="ms-2">Game window connected: {{ childWindowConnected }} ({{ childWindowConnectedRefId }})</span>
      </v-system-bar>
    </v-layout>
  <div>
    <v-container fluid class="fill-height ma-0 pa-0">
    <v-row no-gutters class="fill-height">
      <v-col cols="12" md="4" class="d-flexflex-column justify-center align-center blue lighten-5 pa-2 bg-blue-grey-darken-4">
        
    <Timer
      :initialSeconds="60 * 1"
      :onTick="handleTick"
      :onComplete="handleComplete"
      :initialDate="controllerLoadedAt"
    />
        </v-col>

      <v-col cols="12" md="8" class="d-flex flex-column justify-center align-center teal lighten-5 pa-4">
        <h2>Right Column</h2>
        <p>{{timeLeft}}</p>
        <v-btn @click="openChildWindow">Open Nieuw Venster</v-btn>
        <v-btn @click="sendMessageToChild">Verstuur Bericht</v-btn>
        </v-col>
    </v-row>
  </v-container>
    
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import Timer from '@/components/Timer.vue'; // Zorg ervoor dat het pad correct is
import type { ControllerEvent } from '@/types/controlEvent.ts'
import type { MappableGameEvent } from '@/types/mappableGameEvents';


const childWindow = ref<Window | null>(null); // Typeer de ref als Window of null
const childWindowConnected = ref<boolean | null>(false);
const childWindowConnectedRefId = ref<string | null>(null);
const secondsRemaining = ref<number | null>(null); // Typeer de ref als number of null
const timeLeft = ref<string | null>(null); // Typeer de ref als number of null
const percentageComplete = ref<number | null>(null); // Typeer de ref als number of null
const controllerLoadedAt = new Date(Date.now());
const mappedEventsQueue : Ref<MappableGameEvent[]> = ref([{
  type: 'fixedTime',
  fixedTimeInSeconds: 52,
  calculatedTime: 52,
  cue: 'LIGHTS_FLASH_1S',
  executed: false
},
{
  type: 'fixedTime',
  fixedTimeInSeconds: 50,
  calculatedTime: 50,
  cue: 'AUDIO_THUNDER',
  executed: false
}]);
const nextEvent : Ref<MappableGameEvent | null> = ref(null);
const nextEventTime : Ref<number> = ref(-1);

const gameState: Ref<'ready' | 'running' | ' paused' | 'completed' | null> = ref('ready'); // Correcte type-declaratie

const openChildWindow = () => {
  childWindow.value = window.open('/renderer', '_blank', 'width=1920,height=1000');
  checkChildAlive()
};

const sendMessageToChild = (payload: ControllerEvent) => {
  if (childWindow.value) {
    childWindow.value.postMessage({ type: 'update', payload: payload }, window.location.origin);
  }
};

const checkChildAlive = () => {
  childWindowConnected.value = childWindow.value && !childWindow.value!.closed
}

// Preload even from queue if exists
// If not, set next time to -1 which is unreachable
// Now the tick only needs to check a simple integer value
const preloadNextEventFromQueue = () => {
  if(mappedEventsQueue.value.length > 0) {
    nextEvent.value = mappedEventsQueue.value.shift()!;
    nextEventTime.value = nextEvent.value.calculatedTime;
  }
  else {
    nextEventTime.value = -1;
  }
}

const timerIsDone = ref(false);

preloadNextEventFromQueue()

const handleTick = (seconds : number, percentage : number, time : string) => {
  // Set received values to local scope
  secondsRemaining.value = seconds
  percentageComplete.value = percentage
  timeLeft.value = time

  // Update child window
  let tick : ControllerEvent = {
    sent: new Date(Date.now()),
    type: 'GameTickUpdate',
    message: {
      time: time,
      percentage: 100
    }
  }
  sendMessageToChild(tick)
  checkChildAlive()


  // Process mappable events from queue
  // Condition is that the queue is PRESORTED, 
  // and no more than 1 event can happen at a 
  // certain time, with the exception of random events.
  console.log()
  if(secondsRemaining.value === nextEventTime.value) {
    console.log("in 55")
      let _event : MappableGameEvent = nextEvent.value!;

      let event : ControllerEvent = {
        sent: new Date(Date.now()),
        type: 'GameEvent',
        message: {
          type: _event.cue
      }
  }
    sendMessageToChild(event)
    preloadNextEventFromQueue()
  }
  
};

const handleComplete = () => {
  timerIsDone.value = true;
};

onMounted(() => {
  window.addEventListener('message', (event) => {
    // Check de origin om te zorgen dat het bericht van een betrouwbare bron komt
    if (event.origin !== window.location.origin) {
      return;
    }
    // Verwerk het bericht van het child venster
    if(event.data.payload.type && event.data.payload.type == 'CREATE_WINDOW') {
      childWindowConnectedRefId.value = event.data.payload.refid
    }
    console.log('Bericht ontvangen van het child:', event.data);
  });
});
</script>
