/** Three statements that together allow exactly one combination. */
export function switchClue([alerts, feed, autoplay]: boolean[]): string[] {
  const state = (on: boolean) => on ? 'ON' : 'OFF'
  return [
    `FEED stays ${state(feed)}.`,
    `ALERTS ${alerts === feed ? 'agrees with' : 'goes against'} FEED.`,
    `AUTOPLAY ${autoplay === alerts ? 'agrees with' : 'goes against'} ALERTS.`,
  ]
}
