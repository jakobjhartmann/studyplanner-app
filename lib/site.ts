/** Set by the deploy workflow. Empty for a local run or a deployment at the root of a domain. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Links to the repository only appear once it is known. */
export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? "";
