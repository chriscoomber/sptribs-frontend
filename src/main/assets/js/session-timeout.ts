import { throttle } from 'lodash';

import { KEEP_ALIVE_URL, TIMED_OUT_URL } from '../../steps/urls';

const eventTimer = 5 * 60 * 1000; // 5 minutes
const sessionTimeoutInterval = 20 * 60 * 1000; // 20 minutes
let timeout;

const restartTimeout = () => {
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    window.location.href = `${TIMED_OUT_URL}?lng=${document.documentElement.lang}`;
  }, sessionTimeoutInterval);
};

const pingUserActive = throttle(
  () => {
    fetch(KEEP_ALIVE_URL).then(() => {
      restartTimeout();
    });
  },
  eventTimer,
  { trailing: false }
);

setTimeout(() => {
  ['click', 'touchstart', 'mousemove', 'keypress'].forEach(evt => document.addEventListener(evt, pingUserActive));
}, eventTimer);
restartTimeout();
