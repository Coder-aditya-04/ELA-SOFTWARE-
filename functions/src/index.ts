import { initializeApp } from 'firebase-admin/app';

initializeApp();

export { collectPayment, cancelPayment } from './payments';
export { createCounsellor, setCounsellorActive, createStudentLogin } from './users';
export { reconcileBalances } from './scheduled';
