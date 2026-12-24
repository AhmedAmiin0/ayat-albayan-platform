import { adminCourseCalls, salesCourseCalls } from '@ab/client-core';
import type { BookingRequest } from '@ab/shared';
import { call } from '@ab/mobile-kit';
import { bookingCallsOf } from '@/booking';
import { salesCourseKeys } from '@/core/lib/keys';

const salesCourse = salesCourseCalls(call);
const adminCourse = adminCourseCalls(call);

/**
 * The wizard's routes by booking mode: the assistant's own (a draft until paid) or staff who book
 * (booking.write) at once, the body naming the package. The booking calls are read when called:
 * '@/booking' reaches this module back through the student screens.
 */
export const courseCallsOf = {
  sales: {
    view: salesCourse.view,
    viewKey: salesCourseKeys.course,
    check: (body: BookingRequest) => bookingCallsOf.sales.check(body),
    checkKey: salesCourseKeys.check,
    book: (body: BookingRequest) => bookingCallsOf.sales.book(body),
  },
  admin: {
    view: adminCourse.view,
    viewKey: salesCourseKeys.adminCourse,
    check: (body: BookingRequest) => bookingCallsOf.admin.check(body),
    checkKey: salesCourseKeys.adminCheck,
    book: (body: BookingRequest) => bookingCallsOf.admin.book(body),
  },
};
