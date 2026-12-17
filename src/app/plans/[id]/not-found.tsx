import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function PlanNotFound() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-muted-foreground">
          <FileSearch className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-foreground">
          Investment Plan Not Found
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          The saved plan you requested does not exist or may have been deleted.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/plans">
            <ArrowLeft className="h-4 w-4" />
            Return to Saved Plans
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
