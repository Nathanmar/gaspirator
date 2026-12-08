import { createMockBackOffice } from "./back-office-mock";
import type { BackOfficeApi } from "./back-office-types";

// MOCKED until the API serves the back-office routes of the full contract: then this becomes the
// real calls, with the same signatures, and the pages keep working as they are.
export const backOffice: BackOfficeApi = createMockBackOffice();
