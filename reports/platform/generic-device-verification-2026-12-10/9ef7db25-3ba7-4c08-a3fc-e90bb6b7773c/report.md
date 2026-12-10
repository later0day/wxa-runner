# 通用设备验证结果

环境：runner；客户端声明，非硬件认证。11 类检查 / 22 个应用检查项。

| 应用 | API | 状态 |
| --- | --- | --- |
| 京东 | getLocation | BLOCKED |
| 拼多多 | getLocation | BLOCKED |
| 小象 | getLocation | BLOCKED |
| 京东 | getConnectedWifi | UNSUPPORTED |
| 美团 | getConnectedWifi | UNSUPPORTED |
| 拼多多 | getLocalIPAddress | UNSUPPORTED |
| 美团 | getLocalIPAddress | UNSUPPORTED |
| 拼多多 | getScreenRecordingState | UNSUPPORTED |
| 小象 | getScreenRecordingState | UNSUPPORTED |
| 京东 | getUserProfile | BLOCKED |
| 拼多多 | getUserProfile | BLOCKED |
| 美团 | getRiskControlFingerprint | BLOCKED |
| 小象 | startAccelerometer | UNSUPPORTED |
| 拼多多 | onUserCaptureScreen | NOT_TRIGGERED |
| 美团 | onUserCaptureScreen | NOT_TRIGGERED |
| 小象 | onUserCaptureScreen | NOT_TRIGGERED |
| 拼多多 | onScreenRecordingStateChanged | NOT_TRIGGERED |
| 美团 | onScreenRecordingStateChanged | NOT_TRIGGERED |
| 小象 | onScreenRecordingStateChanged | NOT_TRIGGERED |
| 京东 | onMemoryWarning | NOT_TRIGGERED |
| 拼多多 | onMemoryWarning | NOT_TRIGGERED |
| 小象 | onAccelerometerChange | NOT_TRIGGERED |

API 契约完整：否。业务身份、PDD 原 46 槽位及小象签约须另附原业务证据，未判通过。
