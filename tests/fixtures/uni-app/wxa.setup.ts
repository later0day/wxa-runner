export default ({ env }) => ({
  storage: { token: env.WXA_TOKEN || 'uni-docs-token' },
  network: { routes: { 'POST **/api/orders': { status: 201, body: { id: 'docs-order' } } } }
});
