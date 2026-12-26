import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GALLERY_DRIVE_FOLDER_ID,
  extractDriveFolderId,
  formatGalleryTitle,
  parseEmbeddedDriveGalleryHtml,
} from '@/lib/drive-gallery-photos';

describe('Google Drive Gallery Integration', () => {
  it('extracts folder IDs from plain IDs and shared Drive URLs', () => {
    expect(
      extractDriveFolderId(
        'https://drive.google.com/drive/folders/1JVVoPNFaGHBVbNRnj-AQpT05Fry3dDGc?usp=sharing',
        DEFAULT_GALLERY_DRIVE_FOLDER_ID
      )
    ).toBe('1JVVoPNFaGHBVbNRnj-AQpT05Fry3dDGc');

    expect(
      extractDriveFolderId('1AbCdEfGhIjKlMnOpQrStUvWxYz', DEFAULT_GALLERY_DRIVE_FOLDER_ID)
    ).toBe('1AbCdEfGhIjKlMnOpQrStUvWxYz');

    expect(extractDriveFolderId(undefined, DEFAULT_GALLERY_DRIVE_FOLDER_ID)).toBe(
      DEFAULT_GALLERY_DRIVE_FOLDER_ID
    );
  });

  it('formats clean titles from Drive image filenames', () => {
    expect(formatGalleryTitle('_AR90985.JPG')).toBe('AR90985');
    expect(formatGalleryTitle('arm_1.JPG')).toBe('Arm 1');
    expect(formatGalleryTitle('debate_1.JPG')).toBe('Debate 1');
    expect(formatGalleryTitle('tech-quiz-finals_2027.webp')).toBe('Tech Quiz Finals 2027');
  });

  it('parses embedded Drive folder HTML, filters non-images, and deduplicates IDs', () => {
    const sampleHtml = `
      <div class="flip-entry" id="entry-1abcDefGhIjKlMnOp1"><div class="flip-entry-info"><div class="flip-entry-title">_AR90985.JPG</div></div></div>
      <div class="flip-entry" id="entry-1abcDefGhIjKlMnOp2"><div class="flip-entry-info"><div class="flip-entry-title">arm_1.JPG</div></div></div>
      <div class="flip-entry" id="entry-1abcDefGhIjKlMnOp1"><div class="flip-entry-info"><div class="flip-entry-title">_AR90985.JPG</div></div></div>
      <div class="flip-entry" id="entry-1abcDefGhIjKlMnOp3"><div class="flip-entry-info"><div class="flip-entry-title">debate_1.JPG</div></div></div>
      <div class="flip-entry" id="entry-1abcDefGhIjKlMnOp4"><div class="flip-entry-info"><div class="flip-entry-title">notes.pdf</div></div></div>
    `;

    const photos = parseEmbeddedDriveGalleryHtml(sampleHtml);
    expect(photos).toHaveLength(3);
    expect(photos.map((p) => p.filename)).toEqual(['_AR90985.JPG', 'arm_1.JPG', 'debate_1.JPG']);
    expect(photos[0]).toMatchObject({
      id: 'drive-1abcDefGhIjKlMnOp1',
      fileId: '1abcDefGhIjKlMnOp1',
      title: 'AR90985',
      imageUrl: 'https://lh3.googleusercontent.com/d/1abcDefGhIjKlMnOp1=w1200',
      thumbUrl: 'https://lh3.googleusercontent.com/d/1abcDefGhIjKlMnOp1=w800',
      category: 'Live Archive',
    });
  });
});
