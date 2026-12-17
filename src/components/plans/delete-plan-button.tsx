"use client";

import * as React from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ApiResponse } from "@/types/dca";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface DeletePlanButtonProps {
  planId: string;
  planName: string;
  onDeleted: () => void;
  variant?: "icon" | "full";
}

export function DeletePlanButton({
  planId,
  planName,
  onDeleted,
  variant = "icon",
}: DeletePlanButtonProps) {
  const [open, setOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const handleConfirmDelete = async (event: React.MouseEvent) => {
    event.preventDefault();
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/plans/${encodeURIComponent(planId)}`, {
        method: "DELETE",
      });
      const payload: ApiResponse<{ id: string; deleted: boolean }> =
        await response.json();

      if (!response.ok || !payload.success) {
        const errorMessage = !payload.success
          ? payload.error.message
          : "Failed to delete investment plan.";
        toast.error(errorMessage);
        return;
      }

      toast.success(`Deleted "${planName}"`);
      setOpen(false);
      onDeleted();
    } catch {
      toast.error("Network error while deleting plan. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {variant === "full" ? (
          <Button
            variant="outline"
            size="sm"
            className="border-[#DC2626]/30 text-[#DC2626] hover:bg-[#DC2626]/10 hover:text-[#DC2626] dark:text-[#F87171]"
          >
            <Trash2 className="h-4 w-4" />
            Delete Plan
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:bg-[#DC2626]/10 hover:text-[#DC2626]"
            aria-label={`Delete ${planName}`}
            title="Delete plan"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Investment Plan?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently remove{" "}
            <span className="font-semibold text-foreground">
              &ldquo;{planName}&rdquo;
            </span>{" "}
            and its saved yearly breakdown from the database. This action cannot
            be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirmDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              "Delete Plan"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
