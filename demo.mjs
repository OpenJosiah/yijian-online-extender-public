import { createRoom } from "./src/session.mjs";

const step = createRoom({ until: 60_000, voteMs: 5_000 });
const sequence = [
  [100, { kind: "propose", side: 0, vote: 0 }],
  [110, { kind: "answer", side: 0, vote: 1, accept: true }],
  [120, { kind: "answer", side: 1, vote: 1, accept: true }],
  [200, { kind: "propose", side: 1, vote: 1 }],
  [250, { kind: "disconnect", resumeBy: 9_000 }],
  [700, { kind: "resume" }],
];

for (const [time, input] of sequence) {
  const { event, rate, wakeAt } = step(time, input);
  console.log(time, event, rate + "x", "next=" + wakeAt);
}
