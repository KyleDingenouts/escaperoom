const initCuesExternal = [{
  type: 'fixedTime',
  fixedTimeInSeconds: 52,
  cue: 'LIGHTS_FLASH_1S',
  executed: false,
  lengthType: 'singleEvent'
},
{
  type: 'random',
  cue: 'RANDOM_EVENT',
  executed: false,
  lengthType: 'singleEvent'
},
{
  type: 'fixedTime',
  fixedTimeInSeconds: 46,
  cue: 'LIGHTS_FLASH_1S',
  executed: false,
  lengthType: 'singleEvent'
},
{
  type: 'fixedTime',
  fixedTimeInSeconds: 43,
  cue: 'LIGHTS_FLASH_1S',
  executed: false,
  lengthType: 'singleEvent',
  payload: {
    color: 'red'
  }
},
{
  type: 'fixedTime',
  fixedTimeInSeconds: 1,
  cue: 'LIGHTS_FLASH_1S',
  executed: false,
  lengthType: 'singleEvent'
},
]

export default initCuesExternal;