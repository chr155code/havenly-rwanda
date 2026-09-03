import { createServerFn } from "@tanstack/react-start";
import type { OwnerContact } from "./contact.server";

/** Returns the owner/agent contact details for a House in Rwanda advert. */
export const getOwnerContact = createServerFn({ method: "GET" })
  .inputValidator((data: { url: string }) => {
    if (typeof data?.url !== "string" || !data.url.startsWith("https://www.houseinrwanda.com/property/")) {
      throw new Error("Invalid property url");
    }
    return { url: data.url };
  })
  .handler(async ({ data }): Promise<OwnerContact> => {
    const { fetchOwnerContact } = await import("./contact.server");
    return fetchOwnerContact(data.url);
  });
