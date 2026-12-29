import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "../src/session.mjs";

const offer = (side, vote) => ({ kind: "propose", side, vote });
const respond = (side, vote, accept) => ({ kind: "answer", side, vote, accept });

test("另一席同意才生效，晚到的旧票和重复确认均无效", () => {
  const step = createRoom({ until: 1000, voteMs: 100 });
  assert.equal(step(0, offer(0, 0)).wakeAt, 100);
  assert.equal(step(0, offer(1, 0)).event, "ignored");
  assert.equal(step(1, respond(0, 1, true)).rate, 1);
  assert.equal(step(2, respond(1, 0, true)).rate, 1);
  assert.equal(step(3, respond(1, 1, true)).rate, 2);
  assert.equal(step(4, respond(1, 1, true)).event, "ignored");
  assert.equal(step(5, offer(1, 1)).vote, 2);
  assert.equal(step(6, respond(0, 1, true)).event, "ignored");
  assert.equal(step(7, respond(0, 2, true)).rate, 1);
});

test("拒绝与到点答复均不切换倍率，协商结束不关闭房间", () => {
  const step = createRoom({ until: 100, voteMs: 10 });
  step(0, offer(0, 0));
  assert.equal(step(5, respond(1, 1, false)).event, "declined");
  step(7, offer(1, 1));
  const result = step(17, respond(0, 2, true));
  assert.deepEqual(result, { event: "vote-ended", rate: 1, vote: 2, proposer: -1, wakeAt: 100 });
});

test("掉线撤销提议，重复掉线不能延长宽限期，重连保留已确认倍率", () => {
  const step = createRoom({ until: 100, voteMs: 10 });
  step(0, offer(1, 0));
  step(1, respond(0, 1, true));
  step(2, offer(1, 1));
  assert.equal(step(4, { kind: "disconnect", resumeBy: 30 }).wakeAt, 30);
  assert.equal(step(5, { kind: "disconnect", resumeBy: 40 }).wakeAt, 30);
  assert.equal(step(6, offer(0, 2)).event, "ignored");
  assert.equal(step(7, { kind: "resume" }).rate, 2);
  assert.equal(step(8, respond(0, 2, true)).event, "ignored");
});

test("多个时限同时到达，先处理房间终止，迟到的重连不复活房间", () => {
  for (const [until, accessUntil, reason] of [[10, 10, "expired"], [10, 20, "timeout"], [20, 20, "offline"]]) {
    const step = createRoom({ until, accessUntil });
    assert.equal(step(1, { kind: "disconnect", resumeBy: 10 }).wakeAt, 10);
    assert.equal(step(10, { kind: "resume" }).event, reason);
    assert.equal(step(11).wakeAt, null);
  }
});

test("拒绝倒退时间和非法参数", () => {
  assert.throws(() => createRoom({ until: NaN }), RangeError);
  const step = createRoom({ until: 100 });
  step(2);
  assert.throws(() => step(1), RangeError);
  assert.equal(step(3, offer(2, 0)).event, "ignored");
  assert.throws(() => step(4, { kind: "disconnect", resumeBy: 3 }), RangeError);
});
