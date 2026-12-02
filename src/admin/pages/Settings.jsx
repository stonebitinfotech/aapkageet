import { useEffect, useState } from 'react';
import { ImageField } from '../components/Media';
import { Card, Input, PageHeader, Select, Tabs, Toggle, useUi } from '../components/ui';
import { api } from '../lib/api';

const TABS = [['general', 'General'], ['branding', 'Logo & favicon'], ['seo', 'SEO'], ['payments', 'Payments'], ['email', 'Email'], ['social', 'Social'], ['scripts', 'Custom code'], ['checkout', 'Orders']];
const CODE = { rows: 9, spellCheck: false, autoComplete: 'off', style: { fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 12.5, whiteSpace: 'pre', resize: 'vertical' } };

/* Boxes of Custom code that start the Meta Pixel (fbq('init', …)). */
const pixelSlots = (code = {}) => [['head', 'Header'], ['bodyStart', 'Body'], ['footer', 'Footer']]
  .filter(([key]) => /fbq\(\s*['"]init['"]/.test(code[key] || '')).map(([, label]) => label);

export default function Settings() {
  const { toast } = useUi();
  const [s, setS] = useState(null);
  const [tab, setTab] = useState('general');
  const [saving, setSaving] = useState(false);
  const [testTo, setTestTo] = useState('');
  useEffect(() => { api('/settings').then(setS); }, []);
  if (!s) return <div className="ad-skel" style={{ height: 400 }} />;

  const g = (group) => s[group] || {};
  const set = (group, field) => (value) => setS((x) => ({ ...x, [group]: { ...x[group], [field]: value } }));
  const field = (group, name, label, props = {}) => <Input label={label} value={g(group)[name]} onChange={set(group, name)} {...props} />;

  async function save() {
    setSaving(true);
    try { setS(await api('/settings', { method: 'PUT', body: { [tab]: s[tab] } })); toast('Settings saved'); } catch (e) { toast(e.message, 'error'); } finally { setSaving(false); }
  }
  async function testEmail() {
    try { await api('/settings/test-email', { method: 'POST', body: { to: testTo } }); toast('Test email sent'); } catch (e) { toast(e.message, 'error'); }
  }

  return (
    <>
      <PageHeader title="Settings" description="Site details, branding, payments and email.">
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      </PageHeader>
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <div style={{ maxWidth: 860 }}>
        {tab === 'general' && (
          <Card><div className="ad-form">
            <div className="ad-row">{field('general', 'siteName', 'Site name')}{field('general', 'tagline', 'Tagline')}</div>
            <div className="ad-row">{field('general', 'supportEmail', 'Support email', { type: 'email' })}{field('general', 'supportPhone', 'Support phone')}</div>
            <div className="ad-row">{field('general', 'whatsapp', 'WhatsApp number', { hint: 'With country code, e.g. 919876543210' })}{field('general', 'supportHours', 'Support hours')}</div>
            {field('general', 'address', 'Business address', { multiline: true, rows: 2 })}
          </div></Card>
        )}
        {tab === 'branding' && (
          <Card><div className="ad-form">
            <ImageField label="Logo" value={g('branding').logo} onChange={set('branding', 'logo')} hint="Used in the site header/footer. PNG or SVG with a transparent background." />
            <ImageField label="Logo for dark backgrounds" value={g('branding').logoDark} onChange={set('branding', 'logoDark')} />
            <ImageField label="Favicon" value={g('branding').favicon} onChange={set('branding', 'favicon')} hint="Square image, at least 48×48 (PNG or ICO)." />
            <ImageField label="Checkout logo" value={g('branding').checkoutLogo} onChange={set('branding', 'checkoutLogo')} />
          </div></Card>
        )}
        {tab === 'seo' && (
          <Card><div className="ad-form">
            {field('seo', 'defaultTitle', 'Default page title')}
            {field('seo', 'titleSuffix', 'Title ending', { hint: 'Added after each page title, e.g. " – aapkageet.in"' })}
            {field('seo', 'defaultDescription', 'Default meta description', { multiline: true, rows: 3 })}
            <ImageField label="Default share image" value={g('seo').ogImage} onChange={set('seo', 'ogImage')} hint="1200×628 works best." />
            {field('seo', 'googleSiteVerification', 'Google Search Console verification code')}
            <Toggle label="Let search engines index the site" checked={g('seo').robotsIndex} onChange={set('seo', 'robotsIndex')} />
          </div></Card>
        )}
        {tab === 'payments' && (
          <Card title="Razorpay"><div className="ad-form">
            <Toggle label="Take online payments" checked={g('payments').enabled} onChange={set('payments', 'enabled')} hint="Turn on after entering your keys." />
            <Select label="Mode" value={g('payments').razorpayMode} onChange={set('payments', 'razorpayMode')} options={[['test', 'Test — no real money'], ['live', 'Live']]} />
            {field('payments', 'razorpayKeyId', 'Key ID', { placeholder: 'rzp_test_…' })}
            {field('payments', 'razorpayKeySecret', 'Key secret', { type: 'password', autoComplete: 'off', hint: 'Stored encrypted. Shown masked once saved.' })}
            {field('payments', 'razorpayWebhookSecret', 'Webhook secret', { type: 'password', autoComplete: 'off' })}
            <p className="faint" style={{ margin: 0 }}>In Razorpay → Settings → Webhooks add <b>https://aapkageet.in/api/webhooks/razorpay</b> with events payment.captured, order.paid, payment.failed and the same webhook secret.</p>
          </div></Card>
        )}
        {tab === 'email' && (
          <Card title="Outgoing email (SMTP)"><div className="ad-form">
            <div className="ad-row">{field('email', 'host', 'SMTP host', { placeholder: 'smtp.hostinger.com' })}{field('email', 'port', 'Port', { type: 'number' })}</div>
            <Toggle label="Secure connection (SSL, port 465)" checked={g('email').secure} onChange={set('email', 'secure')} />
            <div className="ad-row">{field('email', 'user', 'Username')}{field('email', 'password', 'Password', { type: 'password', autoComplete: 'off', hint: 'Stored encrypted.' })}</div>
            <div className="ad-row">{field('email', 'fromName', 'From name')}{field('email', 'fromEmail', 'From email', { type: 'email' })}</div>
            {field('email', 'adminNotifyEmail', 'Send new order & enquiry alerts to', { type: 'email' })}
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 220 }}><Input label="Send a test email to" type="email" value={testTo} onChange={setTestTo} hint="Save first, then test." /></div>
              <button type="button" className="btn btn-ghost" onClick={testEmail} style={{ marginBottom: 22 }}>Send test</button>
            </div>
          </div></Card>
        )}
        {tab === 'social' && (
          <Card><div className="ad-form">
            {field('social', 'instagram', 'Instagram URL')}{field('social', 'youtube', 'YouTube URL')}
            {field('social', 'facebook', 'Facebook URL')}{field('social', 'twitter', 'X (Twitter) URL')}
          </div></Card>
        )}
        {tab === 'scripts' && (
          <Card title="Custom code"><div className="ad-form">
            <p className="faint" style={{ margin: 0 }}>
              Paste tracking or widget code (Google Analytics, Tag Manager, Meta Pixel, chat widgets, site verification tags…).
              It is added exactly as written to every page of the website, including checkout and thank-you, but not to this admin panel.
              Include the full <code>&lt;script&gt;…&lt;/script&gt;</code> tags. A broken script can break the site, so test after saving.
            </p>
            {pixelSlots(g('scripts')).length > 1 && (
              <p style={{ margin: 0, padding: '10px 12px', borderRadius: 8, background: 'var(--warn-bg)', color: 'var(--warn)' }}>
                The Meta Pixel code is in more than one box ({pixelSlots(g('scripts')).join(', ')}). Keep it only in <b>Header code</b>:
                pasted several times, every page view is counted several times and Meta reports the events as duplicated.
              </p>
            )}
            {field('scripts', 'head', 'Header code', { ...CODE, multiline: true, placeholder: '<script>…</script>', hint: 'Added at the end of <head>. Use for analytics, Tag Manager, Meta Pixel, meta tags.' })}
            {field('scripts', 'bodyStart', 'Body code', { ...CODE, multiline: true, placeholder: '<noscript>…</noscript>', hint: 'Added right after the opening <body> tag. Use for Tag Manager <noscript> and similar.' })}
            {field('scripts', 'footer', 'Footer code', { ...CODE, multiline: true, placeholder: '<script>…</script>', hint: 'Added just before </body>. Use for chat widgets and scripts that should load last.' })}
          </div></Card>
        )}
        {tab === 'checkout' && (
          <Card><div className="ad-form">
            <div className="ad-row">
              {field('checkout', 'orderPrefix', 'Order number prefix', { hint: 'e.g. AG → AG1001' })}
              {field('checkout', 'nextOrderNumber', 'Next order number', { type: 'number' })}
            </div>
          </div></Card>
        )}
      </div>
    </>
  );
}
