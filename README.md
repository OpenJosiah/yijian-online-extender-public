# 联机扩展 · 房间时钟与协商倍速

两名玩家刚同意加速，其中一人又发起减速并掉线。重连后，应该沿用已经确认的两倍速，还是回到最初的一倍速？

这里选取联机扩展的[截止时间计算与撤销提议函数](src/clock.mjs)，配套一个[离线模拟器](src/session.mjs)。模拟器把时间当作参数，能按毫秒复现同一时刻的两次提议、过期答复和重连。示例时长和输入结构仅用于本地演示。

## 运行

使用 Node.js 22 或更高版本，无需安装第三方包。

```shell
node demo.mjs
node --test
```

[示例](demo.mjs)每行依次显示时刻、处理结果、已确认的倍率及下次需要检查的时刻。时间单位是毫秒。

```text
100 proposed 1x next=5100
110 ignored 1x next=5100
120 accepted 2x next=60000
200 proposed 2x next=5200
250 disconnected 2x next=9000
700 resumed 2x next=60000
```

第 110 毫秒发起方自己确认，倍率没有改变。第 120 毫秒另一席同意，加速才生效。掉线会撤掉第二次提议，因此重连后仍是两倍速。

## 时序边界

- 协商时间结束只撤掉本次提议。房间时限、重连时限与资格上限中的最早时刻决定房间何时终止。
- 相等的时间允许按调用顺序处理。恰好到截止时刻的回复已经超时。
- [测试](test/room.test.mjs)覆盖重复确认、旧票、提议过期、掉线、重连和多个时限重合。

## 同系列

[核心扩展系统](https://github.com/OpenJosiah/yijian-quest-extender-public)　/　[便利性扩展](https://github.com/OpenJosiah/yijian-convenience-extender-public)　/　[蓝图工坊](https://github.com/OpenJosiah/yijian-blueprint-workshop-public)　/　[万象工坊](https://github.com/OpenJosiah/yijian-fx-studio-public)

本仓库收录《逸剑风云决》非官方 Mod 工具链的部分源码。未包含服务器、线上通信格式、账号和部署配置。可以离线运行示例和测试。未附开源许可证，其他用途请先联系作者。
