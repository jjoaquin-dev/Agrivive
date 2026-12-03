import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import { documentIdParams, documentUploadBody } from "../model/documents";
import { uploadUserDocument } from "../services/documents.upload";
import { listUserDocuments } from "../services/documents.list";
import { getUserDocumentDownload } from "../services/documents.get";

function documentFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const documentsEndpointRoute = new Elysia()
  .use(sessionAuth)
  .post(
    "/",
    async ({ session, body, status }) => {
      try {
        return status(201, await uploadUserDocument(session.userId, body.purpose, body.file));
      } catch (error) {
        return documentFailure(error, status, "Could not upload document");
      }
    },
    {
      applicantGuard: { roles: ["buyer", "seller"], featureFlag: "accreditation" },
      body: documentUploadBody,
    },
  )
  .get(
    "/",
    async ({ session, status }) => {
      try {
        return await listUserDocuments(session.userId);
      } catch (error) {
        return documentFailure(error, status, "Could not load documents");
      }
    },
    { applicantGuard: { roles: ["buyer", "seller"] } },
  )
  .get(
    "/:id",
    async ({ session, params, status }) => {
      try {
        return await getUserDocumentDownload(session.userId, params.id);
      } catch (error) {
        return documentFailure(error, status, "Could not open document");
      }
    },
    {
      applicantGuard: { roles: ["buyer", "seller"] },
      params: documentIdParams,
    },
  );
