/* Prices are kept in paise, like Shopify (59900 = ₹599.00). */

const grouped = (paise) =>
  (paise / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* Theme format, e.g. "Rs. 1,398.00" */
export const formatMoney = (paise) => `Rs. ${grouped(paise)}`;

/* Checkout format, e.g. "₹1,398.00" */
export const formatRupees = (paise) => `₹${grouped(paise)}`;

/* Value for the price filter inputs, e.g. "100.00" */
export const formatAmount = (rupees) => Number(rupees).toFixed(2);
