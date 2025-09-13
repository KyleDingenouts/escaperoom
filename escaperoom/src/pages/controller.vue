<template>
  <v-layout style="height: 50px">
      <v-system-bar color="indigo-darken-2">
        <v-icon class="ms-2" icon="mdi-dock-window"></v-icon>

        <span class="ms-2">Game window connected: {{ childWindowConnected }} ({{ childWindowConnectedRefId }})</span>
      </v-system-bar>
    </v-layout>

    <v-container v-if="gameState == 'init'" fluid class="fill-height ma-0 pa-0 align-center justify-center">
      <v-card title="Initialize game" variant="tonal">
        <v-sheet class="mx-auto" width="500">
          <v-form>
            <v-text-field
              v-model="initMinutes"
              type="number"
              label="Timer minutes"
            ></v-text-field>
            <v-btn class="mt-2" @click="initialize()">Load game</v-btn>
          </v-form>

          

        </v-sheet>
      </v-card>
    </v-container>

    <v-container v-if="gameState != 'init'" fluid class="fill-height ma-0 pa-0">
    <v-row no-gutters class="fill-height">
      <v-col cols="12" md="4" class="d-flexflex-column justify-center align-center blue lighten-5 pa-2 bg-blue-grey-darken-4">
        
      <Timer
        :initialSeconds="60 * initMinutes"
        :onTick="handleTick"
        :onComplete="handleComplete"
        :initialDate="controllerLoadedAt"
        :gameState="gameState"
      />
       <v-btn @click="openChildWindow">Heropen venster</v-btn>
      </v-col>

      <v-col cols="12" md="8" class="d-flex flex-column teal lighten-5 px-4">       

        <v-card
        >
          <v-card-title>
            Cue table
          </v-card-title>

          <v-card-subtitle class="mb-2 mt-n2">
            cue timer <code>{{timeLeft}}</code>, huidige tijd <code>{{ defaultsCurrentSystemTime.toLocaleTimeString() }}</code>
          </v-card-subtitle>

          <v-divider></v-divider>

          <v-table fixed-header striped="even" density="compact">
            <thead>
              <tr>
                <th class="w-20"></th>
                <th class="w-20">Timecode</th>
                <th class="w-20">Cue</th>
                <th class="w-20">Parameters</th>
              </tr>
            </thead>
            <tbody>
              <v-virtual-scroll :items="cueTable" renderless>
                <template v-slot:default="{ item }">
                  <tr :class="cueIsDone(item) ? `opacity-50` : ``">
                    <td class="w-20">
                      <v-chip v-if="cueIsDone(item)" label variant="tonal" color="grey" size="small">
                        Done
                      </v-chip>
                      <v-chip v-if="cueIsNow(item)" label variant="tonal" color="success" size="small">
                        Now
                      </v-chip>
                      <v-chip v-if="cueIsUpNext(item)" label variant="tonal" color="warning" size="small">
                        Cued
                      </v-chip>
                      <v-chip v-if="cueIsPlanned(item)" label variant="tonal" color="primary" size="small">
                        Planned
                      </v-chip>
                    </td>
                    <td class="w-20">
                      <code>{{ secondsToReadable(item.calculatedTime) }}</code>
                      <span v-if="cueIsUpNext(item)"><code> (in {{ secondsToReadable(secondsRemaining! - item.calculatedTime) }})</code></span>
                      <span v-if="cueIsDone(item)"><code> (at {{ item.executedAt?.toLocaleTimeString() }})</code></span>
                      <span v-if="cueIsNow(item)"><code> sending event...</code></span>
                    </td>
                    <td class="w-20"><code>{{ item.cue }}</code></td>
                    <td class="w-20"><code>{{ item.payload }}</code></td>
                  </tr>
                </template>
              </v-virtual-scroll>
            </tbody>
          </v-table> 
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import Timer from '@/components/Timer.vue'; // Zorg ervoor dat het pad correct is
import type { ControllerEvent } from '@/types/ControllerEvent'
import type { CueGameEvent } from '@/types/CueGameEvent';
import initCuesExternal from '@/assets/cues';


const childWindow = ref<Window | null>(null); // Typeer de ref als Window of null
const childWindowConnected = ref<boolean | null>(false);
const childWindowConnectedRefId = ref<string | null>(null);
const secondsRemaining = ref<number | null>(null); // Typeer de ref als number of null
const timeLeft = ref<string | null>(null); // Typeer de ref als number of null
const percentageComplete = ref<number | null>(null); // Typeer de ref als number of null
const controllerLoadedAt : Date = new Date(Date.now());
const defaultsCurrentSystemTime : Ref<Date> = ref(new Date(Date.now()));
const cueTable : Ref<CueGameEvent[]> = ref([]);

// Init
const initMinutes : Ref<number> = ref(45);
const initCues : Ref<any[]> = ref(initCuesExternal);

// Process all init data to get the gamne in ready staat
const initialize = () : void => {
  initCues.value.forEach((initCue : any) => {
    let calculatedTimeInit : number = 0;
    
    switch (initCue.type) {
      case 'fixedTime':
        // If fixed time, fire event at exactly x seconds
        calculatedTimeInit = initCue.fixedTimeInSeconds
        break;
      case 'relativeTime':
        // If relative, fire event at x % of total timne
        calculatedTimeInit = Math.floor(initCue.relativeTimeFloat * initMinutes.value * 60)
        break;
      case 'random':
        // If random, select a random time to fire the event
        calculatedTimeInit = Math.floor(Math.random() * ((initMinutes.value * 60) - 1)) + 1
        break;
    }

    cueTable.value.push({
      type: initCue.type,
      calculatedTime: calculatedTimeInit,
      cue: initCue.cue,
      payload: initCue.payload,
      executed: false,
      lengthType: initCue.lengthType,
      length: initCue.length
    })
  });

  // Sorteer cue table
  cueTable.value.sort((a,b) => b.calculatedTime - a.calculatedTime);

  openChildWindow();

  // Set gamestate
  gameState.value = 'ready';
}

const nextEventIndex : Ref<number> = ref(0);
const nextEvent : Ref<CueGameEvent | null> = ref(null);
const nextEventTime : Ref<number> = ref(-1);

const gameState: Ref<'init' | 'ready' | 'running' | ' paused' | 'completed'> = ref('init'); // Correcte type-declaratie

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

// Converts a secondsremaing to a readable mm:ss format
const secondsToReadable = (secondsLeft : number) : string => {
  const minutes = Math.floor(secondsLeft / 60);
  const remainingSeconds = secondsLeft % 60;
  return `${minutes < 10 ? '0' : ''}${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
}

const cueIsDone = (item: CueGameEvent) : boolean => {
  if(secondsRemaining == null) { return false }
  return item.calculatedTime > secondsRemaining.value!;
}

const cueIsUpNext = (item: CueGameEvent) : boolean => {
  if(secondsRemaining == null) { return false }
  return item == nextEvent.value;
}

const cueIsNow = (item: CueGameEvent) : boolean => {
  if(secondsRemaining == null) { return false }
  return item.calculatedTime == secondsRemaining.value!;
}

const cueIsPlanned = (item: CueGameEvent) : boolean => {
  if(secondsRemaining == null) { return true }
  return item.calculatedTime < secondsRemaining.value! && item != nextEvent.value;
}

// Preload even from queue if exists
// If not, set next time to -1 which is unreachable
// Now the tick only needs to check a simple integer value
const preloadNextEventFromQueue = () => {
  if(nextEventIndex.value < cueTable.value.length) {
    nextEvent.value = cueTable.value[nextEventIndex.value];
    nextEventTime.value = nextEvent.value.calculatedTime;
    nextEventIndex.value++;
  }
  else {
    nextEvent.value = null;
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
  defaultsCurrentSystemTime.value = new Date(Date.now());
  checkChildAlive()


  // Process mappable events from queue
  // Condition is that the queue is PRESORTED, 
  // and no more than 1 event can happen at a 
  // certain time, with the exception of random events.
  if(secondsRemaining.value === nextEventTime.value) {
    console.log("in 55")
      let _event : CueGameEvent = nextEvent.value!;

      let event : ControllerEvent = {
        sent: new Date(Date.now()),
        type: 'GameEvent',
        message: {
          type: _event.cue
      }
  }
    nextEvent!.value!.executed = true;
    nextEvent!.value!.executedAt = new Date(Date.now());
    sendMessageToChild(event)
    preloadNextEventFromQueue()
  }
  
};

const handleComplete = () => {
  timerIsDone.value = true;
};

onMounted(() => {

  console.log(JSON.stringify(cueTable))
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
