const { collectDevice } = require('../../collect');
Page({
  data: { busy: false, location: false, networkDetails: false, summary: '', capture: '' },
  locationChanged(e) {
    this.setData({ location: e.detail.value });
  },
  networkChanged(e) {
    this.setData({ networkDetails: e.detail.value });
  },
  async collect() {
    if (this.data.busy) return;
    this.setData({ busy: true, summary: '', capture: '' });
    try {
      const capture = await collectDevice(wx, { location: this.data.location, networkDetails: this.data.networkDetails });
      this.setData({
        capture: JSON.stringify(capture, null, 2),
        summary: Object.entries(capture.results)
          .map(([api, result]) => api + '：' + (result.status === 'success' ? '采集成功' : result.error))
          .join('\n')
      });
    } catch (error) {
      this.setData({ summary: error.message });
    } finally {
      this.setData({ busy: false });
    }
  },
  copy() {
    if (this.data.capture) wx.setClipboardData({ data: this.data.capture });
  }
});
