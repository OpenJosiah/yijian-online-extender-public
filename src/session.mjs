import { alarmAt, cancelVote, deadlineReason, due } from "./clock.mjs";

// 离线示例省略传输和持久化。两个席位共用一份已确认的倍率。
export function createRoom({ until, accessUntil = Infinity, voteMs = 5_000 }) {
  if (!Number.isSafeInteger(until) || until < 0 ||
      !(accessUntil === Infinity || (Number.isSafeInteger(accessUntil) && accessUntil >= 0)) ||
      !Number.isSafeInteger(voteMs) || voteMs < 1) {
    throw new RangeError("截止时间或协商时长无效");
  }
  const room = { until, accessUntil, pace: { id: 0, rate: 1, side: -1 } };
  let previous = 0;
  let closed;
  const pace = room.pace;

  function result(event) {
    return { event, rate: pace.rate, vote: pace.id, proposer: pace.side,
      wakeAt: closed ? null : alarmAt(room) };
  }

  function step(now, input = { kind: "tick" }) {
    if (!Number.isSafeInteger(now) || now < previous) throw new RangeError("时间必须单调递增或相等");
    previous = now;
    if (closed) return result(closed);
    if (due(room) <= now) {
      closed = deadlineReason(room, now);
      cancelVote(room);
      return result(closed);
    }
    const elapsed = pace.until <= now;
    if (elapsed) cancelVote(room);

    switch (input.kind) {
      case "disconnect":
        if (!Number.isSafeInteger(input.resumeBy) || input.resumeBy <= now)
          throw new RangeError("重连截止时间应晚于当前时刻");
        room.resumeBy = Math.min(room.resumeBy ?? Infinity, input.resumeBy);
        cancelVote(room);
        return result("disconnected");
      case "resume":
        if (room.resumeBy === undefined) return result("ignored");
        delete room.resumeBy;
        return result("resumed");
      case "tick":
        return result(elapsed ? "vote-ended" : "idle");
      case "propose":
      case "answer":
        if (elapsed) return result("vote-ended");
        if (room.resumeBy !== undefined || (input.side !== 0 && input.side !== 1) ||
            input.vote !== pace.id) return result("ignored");
        if (input.kind === "propose") {
          if (pace.side !== -1) return result("ignored");
          if (!Number.isSafeInteger(now + voteMs)) throw new RangeError("协商时限越界");
          pace.id += 1;
          pace.side = input.side;
          pace.until = now + voteMs;
          return result("proposed");
        }
        if (pace.side !== 1 - input.side || typeof input.accept !== "boolean") return result("ignored");
        if (input.accept) pace.rate = 3 - pace.rate;
        cancelVote(room);
        return result(input.accept ? "accepted" : "declined");
      default:
        throw new TypeError("无法识别的离线操作");
    }
  }
  return step;
}
