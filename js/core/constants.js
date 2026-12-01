/* ============================================================
   js/core/constants.js
   App-wide constants: storage keys, category and status vocabularies.
   ============================================================ */

export const STORAGE_KEY = 'growtech.prototype.v5';
export const SESSION_KEY = 'growtech.prototype.session.v1';
export const CUSTOMER_SESSION_KEY = 'growtech.prototype.customer.v1';
export const THEME_KEY = 'growtech.prototype.theme';

export const CATEGORIES = ['All', 'Tomato', 'Leafy greens', 'Onion', 'Cabbage', 'Capsicum', 'Broccoli'];
export const ORDER_STATUSES = ['new','confirmed','ready','delivered','cancelled'];
export const LOAN_STATUSES = ['out','overdue','returned'];
export const BATCH_STATUSES = ['growing','ready','completed'];
export const LOCATIONS = ['Githurai','Juja','Kikuyu','Nairobi CBD','Ruiru','Thika','Other / pick-up point'];
export const DELIVERY_LOCATIONS = ['Githurai','Juja','Kikuyu','Nairobi CBD','Ruiru','Thika','Nursery pick-up'];
