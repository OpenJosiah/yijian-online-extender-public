// 房间只使用调用方提供的毫秒时间，测试不需要等待真实计时器。
const due = room => Math.min(room.until,room.resumeBy??Infinity,room.accessUntil??Infinity);
const deadlineReason=(room,now)=>room.accessUntil<=now?"expired":room.until<=now?"timeout":"offline";
const alarmAt = room => Math.min(due(room),room.pace?.until??Infinity);

function cancelVote(room) {
  if (!room.pace) return;
  room.pace.side=-1;
  delete room.pace.until;
}

export { due, deadlineReason, alarmAt, cancelVote };
