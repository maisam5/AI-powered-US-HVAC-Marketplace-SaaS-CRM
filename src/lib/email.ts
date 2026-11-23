import { Resend } from "resend";
import { DateTime } from "luxon";

function getResendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function getFromAddress(): string {
  return process.env.EMAIL_FROM || "HVACConnect <onboarding@resend.dev>";
}

function formatSlotInTz(isoUtc: string, timezone: string): string {
  const dt = DateTime.fromISO(isoUtc, { zone: "utc" }).setZone(
    timezone || "America/Chicago"
  );
  return dt.toFormat("EEE, MMM d, yyyy 'at' h:mm a ZZZZ");
}

export async function sendBookingConfirmationCustomerEmail(params: {
  to: string;
  customerName: string;
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  timezone: string;
  serviceType: string;
  startAtIso: string;
  bookingUrl: string;
}) {
  const resend = getResendClient();
  if (!resend) {
    console.info("[EMAIL_SKIP] RESEND_API_KEY not set (customer confirmation)");
    return;
  }

  const when = formatSlotInTz(params.startAtIso, params.timezone);

  await resend.emails
    .send({
      from: getFromAddress(),
      to: params.to,
      subject: `Booking Confirmed: ${params.businessName} on ${when}`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #134E4A;">
          <h2 style="color: #0F766E; margin-bottom: 8px;">Your HVAC Appointment is Confirmed</h2>
          <p style="color: #44605D;">Hi ${params.customerName},</p>
          <p style="color: #44605D;">Your appointment with <strong>${params.businessName}</strong> is scheduled for:</p>
          <div style="background: #F0FDFA; border: 1px solid #CCFBF1; border-radius: 12px; padding: 16px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Date &amp; Time:</strong> ${when}</p>
            <p style="margin: 4px 0;"><strong>Service:</strong> ${params.serviceType}</p>
            <p style="margin: 4px 0;"><strong>Contractor Phone:</strong> ${params.businessPhone}</p>
            <p style="margin: 4px 0;"><strong>Business Address:</strong> ${params.businessAddress}</p>
          </div>
          <p><a href="${params.bookingUrl}" style="display: inline-block; background: #0F766E; color: #FFFFFF; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 600;">View Booking Details</a></p>
        </div>
      `,
    })
    .catch((err) => console.warn("[EMAIL_ERROR_CUSTOMER]", err));
}

export async function sendNewBookingOwnerEmail(params: {
  to: string;
  businessName: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  issueSummary: string;
  urgency: string;
  timezone: string;
  startAtIso: string;
}) {
  const resend = getResendClient();
  if (!resend) {
    console.info("[EMAIL_SKIP] RESEND_API_KEY not set (owner booking)");
    return;
  }

  const when = formatSlotInTz(params.startAtIso, params.timezone);

  await resend.emails
    .send({
      from: getFromAddress(),
      to: params.to,
      subject: `New Booking: ${params.customerName} (${when})`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #134E4A;">
          <h2 style="color: #0F766E;">New Appointment Booked</h2>
          <p style="color: #44605D;">A customer booked via HVACConnect for <strong>${params.businessName}</strong>.</p>
          <div style="background: #F0FDFA; border: 1px solid #CCFBF1; border-radius: 12px; padding: 16px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Customer:</strong> ${params.customerName}</p>
            <p style="margin: 4px 0;"><strong>Phone:</strong> ${params.customerPhone}</p>
            <p style="margin: 4px 0;"><strong>Email:</strong> ${params.customerEmail}</p>
            <p style="margin: 4px 0;"><strong>Time:</strong> ${when}</p>
            <p style="margin: 4px 0;"><strong>Urgency:</strong> ${params.urgency}</p>
            <p style="margin: 4px 0;"><strong>Issue:</strong> ${params.issueSummary}</p>
          </div>
        </div>
      `,
    })
    .catch((err) => console.warn("[EMAIL_ERROR_OWNER]", err));
}

export async function sendEmergencyAlertEmail(params: {
  to: string;
  businessName: string;
  reason: string;
  sessionId: string;
}) {
  const resend = getResendClient();
  if (!resend) {
    console.info("[EMAIL_SKIP] RESEND_API_KEY not set (emergency alert)");
    return;
  }

  await resend.emails
    .send({
      from: getFromAddress(),
      to: params.to,
      subject: `URGENT HVAC Alert for ${params.businessName}`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #7F1D1D;">
          <h2 style="color: #DC2626;">Emergency Lead Flagged</h2>
          <p>The AI assistant flagged an emergency during a customer chat for <strong>${params.businessName}</strong>.</p>
          <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 12px; padding: 16px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Reason:</strong> ${params.reason}</p>
            <p style="margin: 4px 0;"><strong>Session ID:</strong> ${params.sessionId}</p>
          </div>
        </div>
      `,
    })
    .catch((err) => console.warn("[EMAIL_ERROR_EMERGENCY]", err));
}
