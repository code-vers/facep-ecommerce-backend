import { describe, expect, it } from '@jest/globals';
import { COMPANY_LOGO_CID, getCompanyLogoAttachments, toResendAttachments } from './email';

describe('Email utility & Resend attachment mapping', () => {
  it('loads company logo attachment with matching CID when assets/logo.jpg exists', () => {
    const attachments = getCompanyLogoAttachments();
    expect(attachments.length).toBe(1);
    expect(attachments[0].cid).toBe(COMPANY_LOGO_CID);
    expect(attachments[0].filename).toBe('facep-logo.jpg');
  });

  it('converts local logo path attachment into Resend Buffer attachment with contentId', () => {
    const attachments = getCompanyLogoAttachments();
    const mapped = toResendAttachments(attachments);

    expect(mapped).toBeDefined();
    expect(mapped!.length).toBe(1);
    expect(mapped![0].filename).toBe('facep-logo.jpg');
    expect(mapped![0].contentId).toBe(COMPANY_LOGO_CID);
    expect(mapped![0].contentType).toBe('image/jpeg');
    expect(Buffer.isBuffer(mapped![0].content)).toBe(true);
  });
});
