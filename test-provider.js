const assert = require('assert');
const { getStreams } = require('./providers/mkvdrama');

(async () => {
  let requested = '';
  global.fetch = (url) => {
    requested = url;
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ streams: [
      { quality: '1080p', url: 'https://cdn.example/video.mp4', filename: 'S01E02.mkv', host: 'CDN' },
      { quality: '720p', url: 'https://exe.io/short', filename: 'shortener' },
      { quality: '1080p', url: 'https://cdn.example/video.mp4', filename: 'duplicate' }
    ] }) });
  };
  const streams = await getStreams('12345', 'tv', 1, 2);
  assert(requested.includes('/api/addon/streams?'));
  assert(requested.includes('season=1'));
  assert(requested.includes('episode=2'));
  assert.strictEqual(streams.length, 1);
  assert.strictEqual(streams[0].name, 'CVN-MkvDrama');
  assert.strictEqual(streams[0].quality, '1080p');
  console.log('Provider smoke test passed.');
})().catch((error) => { console.error(error); process.exit(1); });
