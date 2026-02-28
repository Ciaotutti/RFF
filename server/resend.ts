// Integration: Resend (connection:conn_resend_01KJJ7CRMY97J14MWR0SFH324N)
import { Resend } from 'resend';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? 'repl ' + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
    ? 'depl ' + process.env.WEB_REPL_RENEWAL
    : null;

  if (!xReplitToken) {
    throw new Error('X-Replit-Token not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X-Replit-Token': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || !connectionSettings.settings.api_key) {
    throw new Error('Resend not connected');
  }
  return { apiKey: connectionSettings.settings.api_key, fromEmail: connectionSettings.settings.from_email };
}

// WARNING: Never cache this client.
// Access tokens expire, so a new client must be created each time.
export async function getUncachableResendClient() {
  const { apiKey, fromEmail } = await getCredentials();
  return {
    client: new Resend(apiKey),
    fromEmail
  };
}

export async function sendStaffInviteEmail(params: {
  to: string;
  staffName: string;
  role: string;
  inviteToken: string;
}) {
  const { client, fromEmail } = await getUncachableResendClient();

  const baseUrl = process.env.REPLIT_DEV_DOMAIN
    ? `https://${process.env.REPLIT_DEV_DOMAIN}`
    : process.env.REPLIT_DEPLOYMENT_URL
    ? `https://${process.env.REPLIT_DEPLOYMENT_URL}`
    : 'http://localhost:5000';

  const inviteUrl = `${baseUrl}/staff-invite/${params.inviteToken}`;
  const roleLabel = params.role === 'organiser' ? 'Organiser' : 'Market Manager';

  const { data, error } = await client.emails.send({
    from: fromEmail || 'onboarding@resend.dev',
    to: params.to,
    subject: `You've been invited to join as a ${roleLabel}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <tr>
                  <td style="background-color: #18181b; padding: 32px 40px; text-align: center;">
                    <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 600;">Market Management Platform</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="margin: 0 0 16px; color: #18181b; font-size: 20px; font-weight: 600;">You're Invited!</h2>
                    <p style="margin: 0 0 16px; color: #52525b; font-size: 15px; line-height: 1.6;">
                      Hi ${params.staffName},
                    </p>
                    <p style="margin: 0 0 24px; color: #52525b; font-size: 15px; line-height: 1.6;">
                      You've been invited to join the Market Management Platform as a <strong style="color: #18181b;">${roleLabel}</strong>. Click the button below to set your password and complete your profile.
                    </p>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="padding: 8px 0 32px;">
                          <a href="${inviteUrl}" style="display: inline-block; background-color: #18181b; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 500;">
                            Accept Invitation
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 0 0 8px; color: #a1a1aa; font-size: 13px; line-height: 1.5;">
                      If the button doesn't work, copy and paste this link into your browser:
                    </p>
                    <p style="margin: 0 0 24px; color: #3b82f6; font-size: 13px; line-height: 1.5; word-break: break-all;">
                      ${inviteUrl}
                    </p>
                    <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
                    <p style="margin: 0; color: #a1a1aa; font-size: 12px; line-height: 1.5; text-align: center;">
                      This invitation was sent to ${params.to}. If you weren't expecting this, you can safely ignore it.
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
  });

  if (error) {
    console.error('Failed to send invite email:', error);
    throw new Error(`Failed to send invite email: ${error.message}`);
  }

  console.log('Invite email sent successfully:', data);
  return data;
}
