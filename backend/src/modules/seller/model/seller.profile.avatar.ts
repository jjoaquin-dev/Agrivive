import { t } from "elysia";

export const sellerProfileAvatarModel = t.Object({
  file: t.File({
    maxSize: 15 * 1024 * 1024,
  }),
});

export type SellerProfileAvatarDTO = {
  file: File;
};
