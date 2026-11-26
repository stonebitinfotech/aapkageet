import { createRoot } from 'react-dom/client';
import CheckoutPage from './CheckoutPage';
import { readCheckoutItems } from './checkoutItems';
import './checkout.css';

// like the store: an empty checkout goes back to the cart
if (!readCheckoutItems().length) {
  window.location.replace('/cart');
} else {
  createRoot(document.getElementById('root')).render(<CheckoutPage />);
}
