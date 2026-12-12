import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_CONTENT_TAG } from "@/lib/content/homepage-data";

/** Bust cached homepage HTML after CMS catalog changes. */
export function revalidatePublicHomepages() {
  revalidateTag(PUBLIC_CONTENT_TAG);
  revalidatePath("/");
  revalidatePath("/en");
  revalidatePath("/bg");
  revalidatePath("/llms.txt");
}
