/** Provenance for a generated reference. Never a claim of physical attestation. */
export function fingerprintReference(input: any) {
  if (!input || input.kind !== 'public-reference' || input.schemaVersion !== 1) throw new Error('无效参考指纹来源');
  const strings = (value: any) => {
    if (!Array.isArray(value) || value.length > 100 || value.some(x => typeof x !== 'string' || x.length > 1000))
      throw new Error('无效参考指纹字段列表');
    return [...value];
  };
  if (!/^[a-f\d]{64}$/.test(input.csvSHA256) || !/^[a-f\d]{64}$/.test(input.sourceRowHash)) throw new Error('缺少 CSV 来源哈希');
  if (!Number.isFinite(Date.parse(input.generatedAt))) throw new Error('无效生成时间');
  const sources = strings(input.sources).map(source => {
    const url = new URL(source);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
      throw new Error('来源必须为无凭据的 HTTPS 文档地址');
    return url.href;
  });
  return {
    kind: 'public-reference',
    schemaVersion: 1,
    attestation: 'not-device-capture',
    generatedAt: input.generatedAt,
    capturedAt: null,
    csvSHA256: input.csvSHA256,
    sourceRowHash: input.sourceRowHash,
    sources,
    hardwareVerified: strings(input.hardwareVerified),
    csvSnapshotFields: strings(input.csvSnapshotFields),
    missingSources: strings(input.missingSources),
    runtimeOverrides: strings(input.runtimeOverrides),
    ...(input.editedAfterImport ? { editedAfterImport: true } : {})
  };
}
