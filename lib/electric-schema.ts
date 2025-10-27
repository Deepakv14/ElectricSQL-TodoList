import { z } from "zod";

export default z.object({
  todo: z.object({
    id: z.number(),
    text: z.string(),
    status: z.boolean(),
  }),
});
