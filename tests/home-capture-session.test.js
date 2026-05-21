const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  HomeCaptureSession,
  MAX_IMAGES,
} = require('../miniprogram/pages/index/home-session.js');

describe('HomeCaptureSession', () => {
  it('requires language before ready', () => {
    const s = new HomeCaptureSession({
      images: ['a.jpg'],
      privacyConsent: true,
    });
    assert.equal(s.getReadiness().status, 'missing_language');
    assert.equal(s.canStartRecognition(), false);
  });

  it('requires at least one image', () => {
    const s = new HomeCaptureSession({
      languageId: 'en',
      privacyConsent: true,
    });
    assert.equal(s.getReadiness().status, 'missing_images');
  });

  it('requires privacy consent to start recognition', () => {
    const s = new HomeCaptureSession({
      languageId: 'en',
      images: ['a.jpg'],
    });
    assert.equal(s.getReadiness().status, 'privacy_required');
    assert.equal(s.canStartRecognition(), false);
  });

  it('is ready when language, images, and consent are set', () => {
    const s = new HomeCaptureSession({
      languageId: 'ja',
      images: ['1.jpg', '2.jpg'],
      privacyConsent: true,
    });
    assert.equal(s.getReadiness().status, 'ready');
    assert.equal(s.canStartRecognition(), true);
  });

  it('caps images at MAX_IMAGES', () => {
    const s = new HomeCaptureSession({ languageId: 'en' });
    const paths = Array.from({ length: MAX_IMAGES + 3 }, (_, i) => `p${i}.jpg`);
    const result = s.addImages(paths);
    assert.equal(result.ok, true);
    assert.equal(s.images.length, MAX_IMAGES);
    assert.equal(s.addImages(['x.jpg']).ok, false);
  });

  it('reorders and removes images', () => {
    const s = new HomeCaptureSession({
      images: ['a', 'b', 'c'],
    });
    s.moveImageUp(1);
    assert.deepEqual(s.images, ['b', 'a', 'c']);
    s.moveImageDown(0);
    assert.deepEqual(s.images, ['a', 'b', 'c']);
    s.removeImage(1);
    assert.deepEqual(s.images, ['a', 'c']);
  });

  it('round-trips JSON', () => {
    const s = new HomeCaptureSession({
      languageId: 'fr',
      images: ['x'],
      privacyConsent: true,
    });
    const restored = HomeCaptureSession.fromJSON(s.toJSON());
    assert.deepEqual(restored.toJSON(), s.toJSON());
  });
});
