import nodemailer from 'nodemailer';

const configured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.NOTIFY_EMAIL);

let transport: nodemailer.Transporter | null = null;
function getTransport() {
  if (transport) return transport;
  const port = Number(process.env.SMTP_PORT) || 587;
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST, port, secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transport;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Emails the church office about a new Let's Connect card. Skipped if SMTP isn't configured. */
export async function notifyNewConnect(c: { name: string; phone?: string; email?: string; residence?: string; intention: string; contactPref: string; heardVia: string; ageGroup: string; gender: string }) {
  if (!configured()) return;
  const lines = [
    `Name: ${c.name}`, c.phone && `Phone: ${c.phone}`, c.email && `Email: ${c.email}`, c.residence && `Lives in: ${c.residence}`,
    `Gender / age: ${c.gender}, ${c.ageGroup}`, `Heard via: ${c.heardVia}`, `Wants: ${c.intention}`, `Contact by: ${c.contactPref}`,
  ].filter(Boolean) as string[];
  try {
    await getTransport().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER, to: process.env.NOTIFY_EMAIL, replyTo: c.email || undefined,
      subject: `[Let's Connect] ${c.name} — ${c.intention}`,
      text: lines.join('\n'),
      html: lines.map((l) => `<p style="margin:2px 0">${esc(l)}</p>`).join(''),
    });
  } catch (err) {
    console.error('[mail] failed to send connect notification:', (err as Error).message);
  }
}

/** Emails the church office about a new testimony. Skipped if SMTP isn't configured. */
export async function notifyNewTestimony(t: { testimony: string; name?: string; contact?: string }) {
  if (!configured()) return;
  try {
    await getTransport().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER, to: process.env.NOTIFY_EMAIL,
      subject: `[Testimony] ${t.name || 'Anonymous'}`,
      text: `${t.testimony}\n\n— ${t.name || 'Anonymous'}${t.contact ? `\n${t.contact}` : ''}`,
      html: `<p style="white-space:pre-wrap">${esc(t.testimony)}</p><hr><p><b>${esc(t.name || 'Anonymous')}</b>${t.contact ? `<br>${esc(t.contact)}` : ''}</p>`,
    });
  } catch (err) {
    console.error('[mail] failed to send testimony notification:', (err as Error).message);
  }
}

/** Emails the prayer team about a new prayer request. Skipped if SMTP isn't configured. */
export async function notifyNewPrayer(p: { firstName: string; lastName: string; phone?: string; email: string; request: string; forLovedOne?: boolean; lovedOneName?: string; wantsContact?: boolean }) {
  if (!configured()) return;
  const name = `${p.firstName} ${p.lastName}`;
  const meta = [p.forLovedOne && `For a loved one${p.lovedOneName ? `: ${p.lovedOneName}` : ''}`, p.wantsContact && 'Would like the prayer team to contact them'].filter(Boolean) as string[];
  try {
    await getTransport().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER, to: process.env.PRAYER_EMAIL || process.env.NOTIFY_EMAIL, replyTo: p.email,
      subject: `[Prayer Request] ${name}${p.wantsContact ? ' — please contact' : ''}`,
      text: `${p.request}\n\n${meta.join('\n')}\n\n— ${name}\n${p.email}${p.phone ? `\n${p.phone}` : ''}`,
      html: `<p style="white-space:pre-wrap">${esc(p.request)}</p>${meta.map((m) => `<p><i>${esc(m)}</i></p>`).join('')}<hr><p><b>${esc(name)}</b><br>${esc(p.email)}${p.phone ? `<br>${esc(p.phone)}` : ''}</p>`,
    });
  } catch (err) {
    console.error('[mail] failed to send prayer notification:', (err as Error).message);
  }
}

/** Emails the church office about a new website message. Silently skipped if SMTP isn't configured. */
export async function notifyNewMessage(m: { name: string; email: string; phone?: string; subject: string; message: string }) {
  if (!configured()) return;
  try {
    await getTransport().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: process.env.NOTIFY_EMAIL,
      replyTo: m.email,
      subject: `[Website] ${m.subject} — ${m.name}`,
      text: `${m.message}\n\n— ${m.name}\n${m.email}${m.phone ? `\n${m.phone}` : ''}`,
      html: `<p style="white-space:pre-wrap">${esc(m.message)}</p><hr><p><b>${esc(m.name)}</b><br>${esc(m.email)}${m.phone ? `<br>${esc(m.phone)}` : ''}</p>`,
    });
  } catch (err) {
    console.error('[mail] failed to send notification:', (err as Error).message);
  }
}
