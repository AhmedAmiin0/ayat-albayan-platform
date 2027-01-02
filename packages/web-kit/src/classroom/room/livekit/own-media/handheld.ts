const PHONE = /Android|iPhone|iPad|Mobile|Tablet/;

/**
 * A phone or tablet: its system takes the camera from a page that is left, and it has a front and a
 * back. An iPad calls itself a Mac, which no touch screen has.
 */
export const isHandheld = ({ userAgent, maxTouchPoints }: Navigator): boolean =>
  PHONE.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1);
