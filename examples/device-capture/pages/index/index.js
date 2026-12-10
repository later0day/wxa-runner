const { collectDevice } = require('../../collect');
const { createVerification } = require('../../verify');
Page({
  data: {
    verifyBusy: false,
    verifyReport: '',
    accelerometer: false,
    environments: ['unknown', 'runner', 'devtools', 'wechat-device'],
    environmentIndex: 0,
    busy: false,
    location: false,
    networkDetails: false,
    summary: '',
    capture: ''
  },
  locationChanged(e) {
    this.setData({ location: e.detail.value });
  },
  networkChanged(e) {
    this.setData({ networkDetails: e.detail.value });
  },
  environmentChanged(e) {
    this.setData({ environmentIndex: Number(e.detail.value) });
  },
  accelerometerChanged(e) {
    this.setData({ accelerometer: e.detail.value });
  },
  async verify() {
    if (this.data.busy || this.data.verifyBusy) return;
    await this.verifier?.close();
    this.verifier = createVerification(wx, {
      location: this.data.location,
      networkDetails: this.data.networkDetails,
      accelerometer: this.data.accelerometer,
      environment: this.data.environments[this.data.environmentIndex]
    });
    this.setData({ verifyBusy: true, verifyReport: '' });
    try {
      this.setData({ verifyReport: JSON.stringify(await this.verifier.run(), null, 2) });
    } catch (error) {
      this.setData({ summary: error.message });
    } finally {
      this.setData({ verifyBusy: false });
    }
  },
  async verifyProfile() {
    if (!this.verifier) this.verifier = createVerification(wx, { environment: this.data.environments[this.data.environmentIndex] });
    const pending = this.verifier.profileFromTap(); // Invoke before any await to retain the actual tap context.
    this.setData({ verifyBusy: true });
    try {
      this.setData({ verifyReport: JSON.stringify(await pending, null, 2) });
    } finally {
      this.setData({ verifyBusy: false });
    }
  },
  copyVerification() {
    if (this.data.verifyReport) wx.setClipboardData({ data: this.data.verifyReport });
  },
  onUnload() {
    void this.verifier?.close();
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
