import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import {
  accreditationOtpVerifyBody,
  accreditationSubmitBody,
} from "../model/accreditation";
import { readMyAccreditation } from "../services/accreditation.me.read";
import { submitAccreditationApplication } from "../services/accreditation.submit";
import { sendAccreditationFallbackOtp } from "../services/accreditation.otp.send";
import { verifyAccreditationFallbackOtp } from "../services/accreditation.otp.verify";

function accreditationFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const accreditationApplicantRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/me",
    async ({ session, status }) => {
      try {
        return await readMyAccreditation(session.userId);
      } catch (error) {
        return accreditationFailure(error, status, "Could not load accreditation status");
      }
    },
    { applicantGuard: { roles: ["buyer", "seller"] } },
  )
  .post(
    "/applications",
    async ({ session, body, status }) => {
      try {
        return status(201, await submitAccreditationApplication(session.userId, body));
      } catch (error) {
        return accreditationFailure(error, status, "Could not submit accreditation application");
      }
    },
    {
      applicantGuard: { roles: ["buyer", "seller"], featureFlag: "accreditation" },
      body: accreditationSubmitBody,
    },
  )
  .post(
    "/otp/send",
    async ({ session, status }) => {
      try {
        return await sendAccreditationFallbackOtp(session.userId);
      } catch (error) {
        return accreditationFailure(error, status, "Could not send verification code");
      }
    },
    { applicantGuard: { roles: ["buyer", "seller"] } },
  )
  .post(
    "/otp/verify",
    async ({ session, body, status }) => {
      try {
        return await verifyAccreditationFallbackOtp(session.userId, body.otp);
      } catch (error) {
        return accreditationFailure(error, status, "Could not verify email code");
      }
    },
    {
      applicantGuard: { roles: ["buyer", "seller"] },
      body: accreditationOtpVerifyBody,
    },
  );
