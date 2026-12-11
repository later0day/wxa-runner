# 录屏状态统一 off（2026-12-11）

`wx.getScreenRecordingState` 在小程序和小游戏中固定返回 `{state:"off",errMsg:"getScreenRecordingState:ok"}`，属于平台模拟策略。旧模板的 on 值和旧 API randomRecording 参数不能覆盖。UI 已移除随机录屏选项，环境生成和解析同样统一 off。

现有 9 台设备环境记录已更新，其他环境字段保留。部署前数据库和密钥备份：`/root/wxa/platform-data/backups/recording-off-2026-12-11T13-06-13-086Z`。现有 3000 服务已重启。

验证：4 个测试文件 55 项通过（设备环境、能力处理器、真实基础库 SDK 回调、平台管理 API）。部署后实际小游戏 wx09a75a3a7bb79b59 v270 的 wx.getScreenRecordingState 返回 off；页面 HTTP 200、运行错误和诊断为空，复验后已停止设备。
