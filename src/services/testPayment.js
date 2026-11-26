import { testPay } from './api';

/*
 * Fake payment window, used instead of Razorpay while the backend runs with TEST_PAYMENTS=true
 * (never in production). No money moves: the backend marks the order paid or failed.
 *
 *   runTestPayment(order) → { status: 'paid', redirectUrl } | { status: 'failed', message } | { status: 'cancelled' }
 */

const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

function choose(order) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Test payment');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;'
      + 'padding:16px;background:rgba(20,8,14,.62);font-family:Poppins,system-ui,sans-serif;';
    overlay.innerHTML = `
      <div style="width:100%;max-width:380px;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 24px 60px -12px rgba(0,0,0,.45);color:#2a1421">
        <div style="background:repeating-linear-gradient(135deg,#ffd23f 0 14px,#2a1421 14px 28px);height:10px"></div>
        <div style="padding:22px 22px 18px;text-align:center">
          <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fff3c4;color:#8a5a00;font-size:11px;font-weight:800;letter-spacing:.12em">TEST MODE</div>
          <h2 style="margin:12px 0 4px;font-size:20px;font-weight:800">Test payment</h2>
          <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#6b5560">No money is charged. Choose what should happen to this order.</p>
          <div style="display:flex;justify-content:space-between;padding:12px 14px;border:1px solid #f0dde5;border-radius:12px;font-size:14px;margin-bottom:18px">
            <span>Order <b data-n></b></span><b data-a></b>
          </div>
          <button type="button" data-o="success" style="width:100%;padding:13px;border:0;border-radius:12px;background:#17733f;color:#fff;font:700 15px Poppins,system-ui,sans-serif;cursor:pointer">Pay <span data-a></span> (test)</button>
          <button type="button" data-o="fail" style="width:100%;margin-top:10px;padding:12px;border:1px solid #e8c3c3;border-radius:12px;background:#fff5f5;color:#b4372b;font:600 14px Poppins,system-ui,sans-serif;cursor:pointer">Fail payment</button>
          <button type="button" data-o="cancel" style="margin-top:12px;border:0;background:none;color:#6b5560;font:500 13px Poppins,system-ui,sans-serif;text-decoration:underline;cursor:pointer">Cancel</button>
        </div>
      </div>`;
    overlay.querySelector('[data-n]').textContent = order.number || '';
    overlay.querySelectorAll('[data-a]').forEach((el) => { el.textContent = rupees(order.amount); });

    const done = (outcome) => {
      document.removeEventListener('keydown', onKey, true);
      overlay.remove();
      resolve(outcome);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done('cancel'); } };
    overlay.addEventListener('click', (e) => {
      const button = e.target.closest('[data-o]');
      if (button) done(button.dataset.o);
      else if (e.target === overlay) done('cancel');
    });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(overlay);
    overlay.querySelector('[data-o="success"]').focus();
  });
}

export async function runTestPayment(order) {
  const outcome = await choose(order);
  if (outcome === 'cancel') return { status: 'cancelled' };
  try {
    const result = await testPay(order.orderId, outcome);
    return { status: 'paid', redirectUrl: result.redirectUrl };
  } catch (error) {
    return { status: 'failed', message: error.message || 'Test payment failed.' };
  }
}
