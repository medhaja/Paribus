import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { parseCSV, validateCSVFormat } from "./csvParser";
import { processBatch, getBatchStatus } from "./batchProcessor";
import { getAllBatches } from "./db";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  hospitals: router({
    // Validate CSV format
    validateCSV: protectedProcedure
      .input(
        z.object({
          content: z.string(),
        })
      )
      .mutation(({ input }) => {
        const validation = validateCSVFormat(input.content);
        return validation;
      }),

    // Process bulk upload
    bulkUpload: protectedProcedure
      .input(
        z.object({
          csvContent: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        // Parse CSV
        const parseResult = parseCSV(input.csvContent);
        if (!parseResult.success || !parseResult.data) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: parseResult.errors?.join(", ") || "Failed to parse CSV",
          });
        }

        // Process batch
        const result = await processBatch(ctx.user.id, parseResult.data);
        return result;
      }),

    // Get batch status
    getBatch: protectedProcedure
      .input(
        z.object({
          batchId: z.string(),
        })
      )
      .query(async ({ input }) => {
        const status = await getBatchStatus(input.batchId);
        if (!status) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Batch not found",
          });
        }
        return status;
      }),

    // List all batches for current user
    listBatches: protectedProcedure.query(async ({ ctx }) => {
      const batches = await getAllBatches(ctx.user.id);
      return batches;
    }),
  }),
});

export type AppRouter = typeof appRouter;
