import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const SORT_OPTIONS = [
  { value: "createdAt", label: "Date Added" },
  { value: "name", label: "Name" },
  { value: "currentValue", label: "Current Value" },
  { value: "purchasePrice", label: "Purchase Price" },
  { value: "year", label: "Year" },
];

interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  sortBy: string;
  sortDir: "asc" | "desc";
  onSortChange: (sortBy: string, sortDir: "asc" | "desc") => void;
}

export default function FilterSheet({
  open,
  onClose,
  sortBy,
  sortDir,
  onSortChange,
}: FilterSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[70vh] overflow-y-auto">
        <SheetHeader className="pb-4">
          <SheetTitle>Sort & Filter</SheetTitle>
        </SheetHeader>

        <div className="space-y-5 pb-6">
          {/* Sort by */}
          <div>
            <Label className="text-sm font-semibold mb-3 block">Sort by</Label>
            <RadioGroup
              value={sortBy}
              onValueChange={(v) => onSortChange(v, sortDir)}
              className="space-y-2"
            >
              {SORT_OPTIONS.map((opt) => (
                <div key={opt.value} className="flex items-center gap-3">
                  <RadioGroupItem value={opt.value} id={`sort-${opt.value}`} />
                  <Label htmlFor={`sort-${opt.value}`} className="text-sm font-normal cursor-pointer">
                    {opt.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Sort direction */}
          <div>
            <Label className="text-sm font-semibold mb-3 block">Direction</Label>
            <div className="flex gap-2">
              <Button
                variant={sortDir === "desc" ? "default" : "outline"}
                size="sm"
                className="flex-1 h-9 text-xs"
                onClick={() => onSortChange(sortBy, "desc")}
              >
                Newest / Highest
              </Button>
              <Button
                variant={sortDir === "asc" ? "default" : "outline"}
                size="sm"
                className="flex-1 h-9 text-xs"
                onClick={() => onSortChange(sortBy, "asc")}
              >
                Oldest / Lowest
              </Button>
            </div>
          </div>

          <Button className="w-full" onClick={onClose}>
            Apply
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
