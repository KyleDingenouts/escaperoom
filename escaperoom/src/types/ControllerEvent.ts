export type ControllerEvent = {
    sent: Date,
    type: 'GameStateUpdate' | 'GameTickUpdate' | 'GameEvent' | 'GameAudioChange',
    message: GameStateUpdate | GameTickUpdate | GameEvent | GameAudioChange
}

export type GameTickUpdate = { 
    time: string,
    percentage: number
}

export type GameEvent = {
    type: string,
    content?: any
}

export type GameAudioChange = {
    trackId: string
}

export type GameStateUpdate= {
    state: string
}