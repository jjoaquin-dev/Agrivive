import { t } from "elysia";

export const adminMeUpdateModel = t.Object({
  name: t.String({ minLength: 1, maxLength: 100 }),
  phone: t.Optional(t.Union([t.String({ maxLength: 32 }), t.Null()])),
});

export type AdminMeUpdateDTO = {
  name: string;
  phone?: string | null;
};

export const adminMeAvatarModel = t.Object({
  file: t.File({
    type: ["image/jpeg", "image/png", "image/webp"],
    maxSize: 5 * 1024 * 1024,
  }),
});
