type AboutInput = { description?: string | null; storageTip?: string | null; bestFor?: string | null };

/** Trimmed text, or null when the seller left it empty. */
export function cleanAboutText(value: string | null | undefined) {
  const text = value?.replace(/\s+/g, " ").trim();
  return text ? text : null;
}

/** The three optional "About this item" fields, ready to save. Only the fields that were sent are returned. */
export function aboutFieldsToSave(body: AboutInput) {
  return {
    ...(body.description !== undefined ? { description: cleanAboutText(body.description) } : {}),
    ...(body.storageTip !== undefined ? { storageTip: cleanAboutText(body.storageTip) } : {}),
    ...(body.bestFor !== undefined ? { bestFor: cleanAboutText(body.bestFor) } : {}),
  };
}
