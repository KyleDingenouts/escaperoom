export type MappableGameEvent = {
    type: 'random' | 'fixedTime' | 'relativeTime',
    randomChance?: number,
    fixedTimeInSeconds?: number,
    relativeTimeFloat?: number,
    calculatedTime: number,
    cue: string,
    payload?: any,
    executed: boolean,
    executedAt?: Date
}