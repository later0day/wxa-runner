# iPhone 12 通用参考模板

组合：iPhone 12 / iOS 18.6 / 微信 8.0.63，390×844 @3，源 CSV 同一行 43 个系统字段。详细来源、限制和复现方式见[说明](../../../docs/reference-fingerprint.md)。

`fingerprint.csv` 可从指纹页面导入；`fingerprint.json` 用于指纹创建 API。均包含明确的 `public-reference` 标记，**不是可送进真机采集入口的采集报告**。

缺少当前定位、Wi-Fi、局域网 IP、实时事件和有效微信凭据。这些信息无法由公开机型规格生成，不能用模板存在或 HTTP 200 代替通过。实际 SDKVersion 由运行器返回 3.18.2，不使用源 CSV 旧版本伪装运行时。

`generation.json` 中模板 ID 是本次本地部署记录，其他部署可重新导入取得自己的 ID；哈希可用于核对内容。
