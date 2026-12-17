import { z } from "zod";

export const createPortfolioSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Portfolio name must be at least 2 characters.")
    .max(80, "Portfolio name cannot exceed 80 characters."),
  description: z
    .string()
    .trim()
    .max(300, "Description cannot exceed 300 characters.")
    .optional()
    .or(z.literal("")),
  initialCash: z.coerce
    .number()
    .min(0, "Starting virtual cash cannot be negative.")
    .max(1_000_000_000, "Starting virtual cash is too large.")
    .default(500000),
});

export const updatePortfolioSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Portfolio name must be at least 2 characters.")
    .max(80, "Portfolio name cannot exceed 80 characters.")
    .optional(),
  description: z
    .string()
    .trim()
    .max(300, "Description cannot exceed 300 characters.")
    .optional()
    .nullable(),
  isDefault: z.boolean().optional(),
});

export const executeTransactionSchema = z
  .object({
    portfolioId: z.string().min(1, "Portfolio is required."),
    type: z.enum(["BUY", "SELL", "DEPOSIT", "WITHDRAWAL", "DIVIDEND"]),
    assetId: z.string().optional().nullable(),
    quantity: z.coerce.number().min(0).optional().default(0),
    price: z.coerce.number().min(0).optional().default(0),
    amountTHB: z.coerce.number().min(0).optional().default(0),
    exchangeRate: z.coerce.number().positive().optional(),
    fee: z.coerce.number().min(0, "Fee cannot be negative.").default(0),
    notes: z.string().trim().max(240).optional().or(z.literal("")),
    executedAt: z.string().datetime().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.type === "BUY" || val.type === "SELL") {
      if (!val.assetId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["assetId"],
          message: "Please select an asset for BUY/SELL trades.",
        });
      }
      if (!val.quantity || val.quantity <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["quantity"],
          message: "Quantity must be greater than zero.",
        });
      }
      if (!val.price || val.price <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["price"],
          message: "Price must be greater than zero.",
        });
      }
    } else {
      if (!val.amountTHB || val.amountTHB <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["amountTHB"],
          message: "Amount (THB) must be greater than zero.",
        });
      }
    }
  });

export const addFavoriteSchema = z.object({
  assetId: z.string().min(1, "Asset ID is required."),
  notes: z.string().trim().max(200).optional().or(z.literal("")),
});

export const timeframeSchema = z.enum(["1W", "1M", "6M", "1Y", "ALL"]).default("ALL");
