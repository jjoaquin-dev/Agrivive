import Elysia from "elysia";
import { accreditationApplicantRoute } from "./index/accreditation";

export const accreditationRoute = new Elysia({ prefix: "/accreditation" }).use(
  accreditationApplicantRoute,
);
