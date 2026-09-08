import { initializeApp } from 'firebase-admin/app';

initializeApp();
// force redeploy to reconcile invoker IAM bindings

export { collectPayment, cancelPayment } from './payments';
export {
  createCounsellor,
  setCounsellorActive,
  resetCounsellorPassword,
  createStudentLogin,
} from './users';
export { reconcileBalances } from './scheduled';
