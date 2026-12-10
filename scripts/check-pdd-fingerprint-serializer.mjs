/** Read-only debugger observation of the ORIGINAL To() serializer input. No SDK source/API replacement. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const directory = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/app-fingerprint-chains');
const device = JSON.parse(fs.readFileSync(path.join(directory, 'plan.json'), 'utf8')).devices.find(d => d.report === 'pdd');
const fields = JSON.parse(fs.readFileSync('reports/platform/wx-api-audit-2026-12-10/pdd-fields.json', 'utf8')).fields;
const result = {
  id: device.id,
  appid: device.appid,
  version: device.version,
  checkedAt: new Date().toISOString(),
  scope:
    'Debugger observation can affect timing. Original To() function, public wx functions and output remain unchanged. Identity/behavior values are never exported.',
  samples: [],
  errors: []
};
await withPlatformOperator(async ({ api, base, token }) => {
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  const context = await browser.newContext();
  await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  let live,
    attached = false;
  const expression = `(()=>{const value=t;const aliases={hooks:'_hooks',serialNum:'wmpfNum',keysWmpf:'wmpfKeys',wxenv:'sceneEnv',appLifeCL:'appLifeCycleList'};const safe=new Set(['sys','batteryInfo','networkType','deviceInfo','brightness','rendererUserAgent','reportVersion','appVersion']);const fields=${JSON.stringify(fields)};return {fields:fields.map(field=>{const name=aliases[field.field]||field.field;const v=value[name];const row={...field,inputName:name,present:v!==undefined,type:Array.isArray(v)?'array':typeof v,nonEmpty:v!==undefined&&v!==null&&v!==''&&(!Array.isArray(v)||v.length>0)};if(typeof v==='string'||Array.isArray(v))row.length=v.length;if(v&&typeof v==='object'&&!Array.isArray(v)){row.objectKeys=Object.keys(v);row.nonEmpty=Object.keys(v).length>0;row.returnedFailure=typeof v.errMsg==='string'&&v.errMsg.includes(':fail');}if(typeof v==='number'&&v<=0)row.nonPositiveNumber=true;if(field.field==='wxSessionState'&&['valid','expired','error'].includes(v))row.sessionState=v;if(safe.has(field.field)&&v!==undefined)row.value=v;return row;})};})()`;
  cdp.on('Debugger.scriptParsed', async event => {
    // Compiled packages may run through eval/new Function without an app-service
    // URL. Identify the serializer in the actual compiled source instead.
    if (attached || event.length < 200000) return;
    try {
      const { scriptSource } = await cdp.send('Debugger.getScriptSource', { scriptId: event.scriptId });
      const marker = 'function To(t){';
      const index = scriptSource.indexOf(marker);
      if (index < 0) return;
      const position = index + marker.length;
      const prefix = scriptSource.slice(0, position);
      const lines = prefix.split('\n');
      const breakpoint = await cdp.send('Debugger.setBreakpoint', {
        location: { scriptId: event.scriptId, lineNumber: lines.length - 1, columnNumber: lines.at(-1).length }
      });
      attached = true;
      result.breakpoint = {
        sourceMarker: marker,
        source: 'PDD compiled app-service containing original To() serializer',
        resolved: !!breakpoint.actualLocation
      };
    } catch (error) {
      result.errors.push('Attach: ' + error.message.slice(0, 150));
    }
  });
  cdp.on('Debugger.paused', async event => {
    try {
      if (result.samples.length < 3) {
        const observed = await cdp.send('Debugger.evaluateOnCallFrame', {
          callFrameId: event.callFrames[0].callFrameId,
          expression,
          returnByValue: true,
          silent: true
        });
        if (observed.exceptionDetails) throw Error('Serializer expression did not evaluate');
        result.samples.push(observed.result.value);
      }
    } catch (error) {
      result.errors.push('Capture: ' + error.message.slice(0, 150));
    } finally {
      await cdp.send('Debugger.resume').catch(() => {});
    }
  });
  try {
    await cdp.send('Debugger.enable');
    live = await api('devices/' + device.id + '/start', 'POST', { owner: 'pdd-serializer-' + device.id });
    await page.goto(base + live.url);
    const deadline = Date.now() + 30000;
    while (result.samples.length < 3 && Date.now() < deadline) await page.waitForTimeout(200);
  } finally {
    await cdp.send('Debugger.disable').catch(() => {});
    await context.close();
    if (live) await api('devices/' + device.id + '/stop', 'POST', {});
    await browser.close();
    fs.writeFileSync(path.join(directory, 'pdd-serializer.json'), JSON.stringify(result, null, 2) + '\n');
  }
});
if (!result.samples.length) throw Error('Original serializer input was not observed; this is not a pass');
console.log(
  JSON.stringify({
    samples: result.samples.length,
    fields: result.samples[0].fields.length,
    present: result.samples[0].fields.filter(f => f.present).length,
    nonEmpty: result.samples[0].fields.filter(f => f.nonEmpty).length,
    errors: result.errors
  })
);
