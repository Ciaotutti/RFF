import { Resend } from 'resend';

const FROM_EMAIL = 'killian@wildatlanticsystems.com';

function getBaseUrl(): string {
  if (process.env.REPLIT_DEPLOYMENT === '1') {
    return 'https://realfoodfestival.app';
  }
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  }
  return 'http://localhost:5000';
}

export async function getUncachableResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY environment variable is not set');
  }
  return {
    client: new Resend(apiKey),
    fromEmail: FROM_EMAIL
  };
}

class ResendRetryableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ResendRetryableError';
  }
}

async function withEmailRetry<T>(
  operation: () => Promise<T>,
  operationName: string,
  maxAttempts = 3
): Promise<T> {
  let lastError: any;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await operation();
      const res = result as any;
      if (res && res.error) {
        const errorMsg = res.error?.message || String(res.error);
        const isRetryable = /429|rate.limit|too.many|5\d{2}|timeout|temporarily/i.test(errorMsg);
        if (isRetryable && attempt < maxAttempts) {
          const delay = Math.min(1000 * Math.pow(2, attempt - 1) + Math.random() * 500, 10000);
          console.warn(
            `[resend] ${operationName} returned error (attempt ${attempt}/${maxAttempts}), retrying in ${Math.round(delay)}ms: ${errorMsg}`
          );
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
      }
      return result;
    } catch (error: any) {
      lastError = error;
      const message = error?.message || '';
      const isRetryable = /429|rate.limit|too.many|5\d{2}|timeout|ECONNRESET|ETIMEDOUT/i.test(message);

      if (isRetryable && attempt < maxAttempts) {
        const delay = Math.min(1000 * Math.pow(2, attempt - 1) + Math.random() * 500, 10000);
        console.warn(
          `[resend] ${operationName} failed (attempt ${attempt}/${maxAttempts}), retrying in ${Math.round(delay)}ms: ${message}`
        );
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function sendStaffInviteEmail(params: {
  to: string;
  staffName: string;
  role: string;
  inviteToken: string;
}) {
  const { client, fromEmail } = await getUncachableResendClient();

  const baseUrl = getBaseUrl();

  const inviteUrl = `${baseUrl}/staff-invite/${params.inviteToken}`;
  const roleLabel = params.role === 'organiser' ? 'Organiser' : 'Market Manager';

  const { data, error } = await withEmailRetry(() => client.emails.send({
    from: fromEmail || 'onboarding@resend.dev',
    to: params.to,
    subject: `Real Food Festival — You've been invited to join as a ${roleLabel}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #faf9f5; font-family: Georgia, 'Times New Roman', serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #faf9f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(45,90,58,0.1);">
                <tr>
                  <td style="background-color: #2d5a3a; padding: 32px 40px; text-align: center;">
                    <h1 style="margin: 0 0 8px; color: #ffffff; font-size: 24px; font-weight: 700; font-family: Georgia, 'Times New Roman', serif; letter-spacing: 0.5px;">Real Food Festival</h1>
                    <p style="margin: 0; color: rgba(255,255,255,0.85); font-size: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">Staff Management Portal</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="margin: 0 0 16px; color: #2d5a3a; font-size: 22px; font-weight: 600; font-family: Georgia, 'Times New Roman', serif;">You're Invited!</h2>
                    <p style="margin: 0 0 16px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      Hi ${params.staffName},
                    </p>
                    <p style="margin: 0 0 24px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      You've been invited to join the <strong style="color: #2d5a3a;">Real Food Festival</strong> team as a <strong style="color: #2d5a3a;">${roleLabel}</strong>. Click the button below to set your password and complete your profile.
                    </p>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="padding: 8px 0 32px;">
                          <a href="${inviteUrl}" style="display: inline-block; background-color: #c8882a; color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 8px; font-size: 15px; font-weight: 600; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                            Accept Invitation
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 0 0 8px; color: #8a9a8e; font-size: 13px; line-height: 1.5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      If the button doesn't work, copy and paste this link into your browser:
                    </p>
                    <p style="margin: 0 0 24px; color: #2d5a3a; font-size: 13px; line-height: 1.5; word-break: break-all; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      ${inviteUrl}
                    </p>
                    <hr style="border: none; border-top: 1px solid #e8e4da; margin: 24px 0;" />
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; line-height: 1.5; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      This invitation was sent to ${params.to}. If you weren't expecting this, you can safely ignore it.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f5f3ed; padding: 20px 40px; text-align: center; border-top: 1px solid #e8e4da;">
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      &copy; ${new Date().getFullYear()} Real Food Festival. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  }), 'sendStaffInviteEmail');

  if (error) {
    console.error('Failed to send invite email:', error);
    throw new Error(`Failed to send invite email: ${error.message}`);
  }

  console.log('Invite email sent successfully:', data);
  return data;
}

export async function sendTraderInviteEmail(params: {
  to: string;
  traderName: string;
  businessName: string;
  inviteToken: string;
}) {
  const { client, fromEmail } = await getUncachableResendClient();

  const baseUrl = getBaseUrl();

  const inviteUrl = `${baseUrl}/trader-invite/${params.inviteToken}`;

  const { data, error } = await withEmailRetry(() => client.emails.send({
    from: fromEmail || 'onboarding@resend.dev',
    to: params.to,
    subject: `Real Food Festival — Your application has been approved!`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #faf9f5; font-family: Georgia, 'Times New Roman', serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #faf9f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(45,90,58,0.1);">
                <tr>
                  <td style="background-color: #2d5a3a; padding: 32px 40px; text-align: center;">
                    <h1 style="margin: 0 0 8px; color: #ffffff; font-size: 24px; font-weight: 700; font-family: Georgia, 'Times New Roman', serif; letter-spacing: 0.5px;">Real Food Festival</h1>
                    <p style="margin: 0; color: rgba(255,255,255,0.85); font-size: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">Trader Portal</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="margin: 0 0 16px; color: #2d5a3a; font-size: 22px; font-weight: 600; font-family: Georgia, 'Times New Roman', serif;">Welcome to Real Food Festival!</h2>
                    <p style="margin: 0 0 16px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      Hi ${params.traderName},
                    </p>
                    <p style="margin: 0 0 16px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      Great news! Your application for <strong style="color: #2d5a3a;">${params.businessName}</strong> has been approved. You're now invited to join the <strong style="color: #2d5a3a;">Real Food Festival</strong> trader community.
                    </p>
                    <p style="margin: 0 0 24px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      Click the button below to set up your account, review your details, and get started.
                    </p>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="padding: 8px 0 32px;">
                          <a href="${inviteUrl}" style="display: inline-block; background-color: #c8882a; color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 8px; font-size: 15px; font-weight: 600; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                            Set Up Your Account
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 0 0 8px; color: #8a9a8e; font-size: 13px; line-height: 1.5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      If the button doesn't work, copy and paste this link into your browser:
                    </p>
                    <p style="margin: 0 0 24px; color: #2d5a3a; font-size: 13px; line-height: 1.5; word-break: break-all; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      ${inviteUrl}
                    </p>
                    <hr style="border: none; border-top: 1px solid #e8e4da; margin: 24px 0;" />
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; line-height: 1.5; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      This invitation was sent to ${params.to}. If you weren't expecting this, you can safely ignore it.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f5f3ed; padding: 20px 40px; text-align: center; border-top: 1px solid #e8e4da;">
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      &copy; ${new Date().getFullYear()} Real Food Festival. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  }), 'sendTraderInviteEmail');

  if (error) {
    console.error('Failed to send trader invite email:', error);
    throw new Error(`Failed to send trader invite email: ${error.message}`);
  }

  console.log('Trader invite email sent successfully:', data);
  return data;
}

export async function sendApplicationReceivedEmail(params: {
  to: string;
  businessName: string;
}) {
  const { client, fromEmail } = await getUncachableResendClient();

  const { data, error } = await withEmailRetry(() => client.emails.send({
    from: fromEmail || 'onboarding@resend.dev',
    to: params.to,
    subject: `Real Food Festival — We've received your application`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #faf9f5; font-family: Georgia, 'Times New Roman', serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #faf9f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(45,90,58,0.1);">
                <tr>
                  <td style="background-color: #2d5a3a; padding: 32px 40px; text-align: center;">
                    <h1 style="margin: 0 0 8px; color: #ffffff; font-size: 24px; font-weight: 700; font-family: Georgia, 'Times New Roman', serif; letter-spacing: 0.5px;">Real Food Festival</h1>
                    <p style="margin: 0; color: rgba(255,255,255,0.85); font-size: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">Trader Applications</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="margin: 0 0 16px; color: #2d5a3a; font-size: 22px; font-weight: 600; font-family: Georgia, 'Times New Roman', serif;">Application Received</h2>
                    <p style="margin: 0 0 16px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      Thank you for submitting your application for <strong style="color: #2d5a3a;">${params.businessName}</strong> to the <strong style="color: #2d5a3a;">Real Food Festival</strong>.
                    </p>
                    <p style="margin: 0 0 16px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      We've received your details and our team will review your application shortly. We'll be in touch once a decision has been made.
                    </p>
                    <p style="margin: 0 0 24px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      In the meantime, if you have any questions, feel free to get in touch with us.
                    </p>
                    <hr style="border: none; border-top: 2px solid #c8882a; margin: 24px 0; max-width: 60px;" />
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; line-height: 1.5; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      This confirmation was sent to ${params.to}.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f5f3ed; padding: 20px 40px; text-align: center; border-top: 1px solid #e8e4da;">
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      &copy; ${new Date().getFullYear()} Real Food Festival. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  }), 'sendApplicationReceivedEmail');

  if (error) {
    console.error('Failed to send application received email:', error);
    throw new Error(`Failed to send application received email: ${error.message}`);
  }

  console.log('Application received email sent successfully:', data);
  return data;
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetToken: string;
}) {
  const { client, fromEmail } = await getUncachableResendClient();

  const baseUrl = getBaseUrl();

  const resetUrl = `${baseUrl}/reset-password/${params.resetToken}`;

  const { data, error } = await withEmailRetry(() => client.emails.send({
    from: fromEmail || 'onboarding@resend.dev',
    to: params.to,
    subject: `Real Food Festival — Reset Your Password`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #faf9f5; font-family: Georgia, 'Times New Roman', serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #faf9f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(45,90,58,0.1);">
                <tr>
                  <td style="background-color: #2d5a3a; padding: 32px 40px; text-align: center;">
                    <h1 style="margin: 0 0 8px; color: #ffffff; font-size: 24px; font-weight: 700; font-family: Georgia, 'Times New Roman', serif; letter-spacing: 0.5px;">Real Food Festival</h1>
                    <p style="margin: 0; color: rgba(255,255,255,0.85); font-size: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">Password Reset</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="margin: 0 0 16px; color: #2d5a3a; font-size: 22px; font-weight: 600; font-family: Georgia, 'Times New Roman', serif;">Reset Your Password</h2>
                    <p style="margin: 0 0 16px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      Hi ${params.name},
                    </p>
                    <p style="margin: 0 0 24px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      We received a request to reset your password for the <strong style="color: #2d5a3a;">Real Food Festival</strong> portal. Click the button below to set a new password. This link will expire in 1 hour.
                    </p>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="padding: 8px 0 32px;">
                          <a href="${resetUrl}" style="display: inline-block; background-color: #c8882a; color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 8px; font-size: 15px; font-weight: 600; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                            Reset Password
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 0 0 8px; color: #8a9a8e; font-size: 13px; line-height: 1.5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      If the button doesn't work, copy and paste this link into your browser:
                    </p>
                    <p style="margin: 0 0 24px; color: #2d5a3a; font-size: 13px; line-height: 1.5; word-break: break-all; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      ${resetUrl}
                    </p>
                    <hr style="border: none; border-top: 1px solid #e8e4da; margin: 24px 0;" />
                    <p style="margin: 0 0 8px; color: #8a9a8e; font-size: 12px; line-height: 1.5; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.
                    </p>
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; line-height: 1.5; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      This email was sent to ${params.to}.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f5f3ed; padding: 20px 40px; text-align: center; border-top: 1px solid #e8e4da;">
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      &copy; ${new Date().getFullYear()} Real Food Festival. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  }), 'sendPasswordResetEmail');

  if (error) {
    console.error('Failed to send password reset email:', error);
    throw new Error(`Failed to send password reset email: ${error.message}`);
  }

  console.log('Password reset email sent successfully:', data);
  return data;
}

export async function sendTraderMessageEmail(params: {
  to: string;
  traderName: string;
  senderName: string;
  messagePreview: string;
  conversationUrl: string;
  subject: string;
}) {
  const { client, fromEmail } = await getUncachableResendClient();

  const preview = params.messagePreview.length > 200
    ? params.messagePreview.substring(0, 200) + '...'
    : params.messagePreview;

  const { data, error } = await withEmailRetry(() => client.emails.send({
    from: fromEmail || 'onboarding@resend.dev',
    to: params.to,
    subject: `Real Food Festival — New message: ${params.subject}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #faf9f5; font-family: Georgia, 'Times New Roman', serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #faf9f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(45,90,58,0.1);">
                <tr>
                  <td style="background-color: #2d5a3a; padding: 32px 40px; text-align: center;">
                    <h1 style="margin: 0 0 8px; color: #ffffff; font-size: 24px; font-weight: 700; font-family: Georgia, 'Times New Roman', serif; letter-spacing: 0.5px;">Real Food Festival</h1>
                    <p style="margin: 0; color: rgba(255,255,255,0.85); font-size: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">Trader Portal</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="margin: 0 0 16px; color: #2d5a3a; font-size: 22px; font-weight: 600; font-family: Georgia, 'Times New Roman', serif;">You have a new message</h2>
                    <p style="margin: 0 0 16px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      Hi ${params.traderName},
                    </p>
                    <p style="margin: 0 0 8px; color: #4a5a4e; font-size: 15px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      <strong style="color: #2d5a3a;">${params.senderName}</strong> from Real Food Festival has sent you a message:
                    </p>
                    <table width="100%" cellpadding="0" cellspacing="0" style="margin: 16px 0 24px;">
                      <tr>
                        <td style="background-color: #f5f3ed; border-left: 4px solid #c8882a; padding: 16px 20px; border-radius: 0 8px 8px 0;">
                          <p style="margin: 0; color: #4a5a4e; font-size: 14px; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-style: italic;">
                            &ldquo;${preview}&rdquo;
                          </p>
                        </td>
                      </tr>
                    </table>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="padding: 8px 0 32px;">
                          <a href="${params.conversationUrl}" style="display: inline-block; background-color: #c8882a; color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 8px; font-size: 15px; font-weight: 600; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                            View &amp; Reply
                          </a>
                        </td>
                      </tr>
                    </table>
                    <hr style="border: none; border-top: 1px solid #e8e4da; margin: 24px 0;" />
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; line-height: 1.5; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      This notification was sent to ${params.to}. You are receiving this because you have an active trader account with Real Food Festival.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f5f3ed; padding: 20px 40px; text-align: center; border-top: 1px solid #e8e4da;">
                    <p style="margin: 0; color: #8a9a8e; font-size: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                      &copy; ${new Date().getFullYear()} Real Food Festival. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  }), 'sendTraderMessageEmail');

  if (error) {
    console.error('Failed to send trader message email:', error);
    throw new Error(`Failed to send trader message email: ${error.message}`);
  }

  console.log('Trader message email sent successfully:', data);
  return data;
}
