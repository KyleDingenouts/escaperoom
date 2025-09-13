export type CueGameEvent = {
    type: 'random' | 'fixedTime' | 'relativeTime',
    fixedTimeInSeconds?: number,
    relativeTimeFloat?: number,
    calculatedTime: number,
    cue: string,
    payload?: any,
    executed: boolean,
    executedAt?: Date,
    lengthType: 'fixedSeconds' | 'singleEvent' | 'tillEnd',
    length?: number
}