import { expect, test } from '@open-wxa/wxa-runner-playwright';

test.use({
  wxaProject: 'tests/fixtures/uni-app/dist/build/mp-weixin',
  wxaServerOptions: { setup: 'tests/fixtures/uni-app/wxa.setup.ts' }
});

test('[uni.fixture] 文档的 Playwright fixture 驱动真实 Vue 3 产物并断言业务请求', async ({ miniProgram }) => {
  await miniProgram.route('POST **/api/orders', request => ({ status: 201, body: { id: `order-${request.body.count}` } }));
  await miniProgram.open('pages/index/index');
  await expect(miniProgram.current.locator('#token')).toHaveText('uni-docs-token');
  await miniProgram.current.locator('#add').click();
  await miniProgram.current.locator('#order').click();
  await expect(miniProgram.current.locator('#result')).toHaveText('提交成功：order-1');
  const request = await miniProgram.waitForRequest('POST **/api/orders');
  expect(request.body).toEqual({ skuId: 1, count: 1 });
  await miniProgram.current.locator('#detail').click();
  await expect(miniProgram).toHavePath('pages/detail/detail');
  await expect(miniProgram.current.locator('#id')).toHaveText('id=42');
  await expect(miniProgram.current.locator('#global')).toHaveText('pinia=1');
});
