import { trpc } from "@/lib/trpc";
import { CARD_CATEGORIES, CARD_CONDITIONS, CARD_STATUSES } from "@shared/types";
import Papa from "papaparse";
import { useCallback, useRef, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Upload, FileText, CheckCircle2, AlertCircle, Loader2, Download } from "lucide-react";
import { cn } from "@/lib/utils";

// The canonical fields we want to import
const TARGET_FIELDS = [
  { key: "name", label: "Card Name *", required: true },
  { key: "category", label: "Category" },
  { key: "player", label: "Player / Character" },
  { key: "team", label: "Team" },
  { key: "year", label: "Year" },
  { key: "setName", label: "Set Name" },
  { key: "cardNumber", label: "Card Number" },
  { key: "parallel", label: "Parallel / Variant" },
  { key: "serialNumber", label: "Numbered Card" },
  { key: "condition", label: "Condition" },
  { key: "purchasePrice", label: "Purchase Price ($)" },
  { key: "currentValue", label: "Current Value ($)" },
  { key: "purchaseDate", label: "Purchase Date" },
  { key: "status", label: "Status" },
  { key: "isRookie", label: "Rookie (true/false)" },
  { key: "isAutograph", label: "Autograph (true/false)" },
  { key: "isPatch", label: "Patch (true/false)" },
  { key: "isGraded", label: "Graded (true/false)" },
  { key: "gradeCompany", label: "Grade Company" },
  { key: "gradeValue", label: "Grade Value" },
  { key: "notes", label: "Notes" },
  { key: "skip", label: "— Skip this column —" },
];

const TEMPLATE_CSV = `name,category,player,team,year,setName,cardNumber,parallel,serialNumber,condition,purchasePrice,currentValue,purchaseDate,status,isRookie,isAutograph,isPatch,isGraded,gradeCompany,gradeValue,notes
Charizard Holo,pokemon,,,1999,Base Set,4,,, near_mint,50,250,1999-01-01,collection,false,false,false,false,,,
Lionel Messi,soccer,Lionel Messi,Barcelona,2021,Topps Chrome,10,Gold Refractor,42/100,gem_mint,200,500,2021-06-15,collection,false,false,false,true,PSA,10,
LeBron James Rookie,basketball,LeBron James,Cleveland Cavaliers,2003,Topps,221,,, near_mint,100,800,2003-01-01,collection,true,false,false,false,,,
`;

type ColumnMapping = Record<string, string>; // csvColumn -> targetField

interface ParsedData {
  headers: string[];
  rows: Record<string, string>[];
}

function autoMap(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

  const fieldAliases: Record<string, string[]> = {
    name: ["name", "cardname", "card", "title"],
    category: ["category", "type", "sport", "game"],
    player: ["player", "character", "athlete", "playername"],
    team: ["team", "club", "franchise"],
    year: ["year", "season", "releaseyear"],
    setName: ["setname", "set", "series", "product"],
    cardNumber: ["cardnumber", "number", "num", "cardnum", "#"],
    parallel: ["parallel", "variant", "refractor", "color"],
    serialNumber: ["serialnumber", "serial", "numbered", "print"],
    condition: ["condition", "grade", "cond"],
    purchasePrice: ["purchaseprice", "buyprice", "paid", "cost", "price"],
    currentValue: ["currentvalue", "value", "worth", "fmv", "marketvalue"],
    purchaseDate: ["purchasedate", "buydate", "acquired", "date"],
    status: ["status", "location", "where"],
    isRookie: ["isrookie", "rookie", "rc"],
    isAutograph: ["isautograph", "autograph", "auto", "signed"],
    isPatch: ["ispatch", "patch", "relic", "memorabilia"],
    isGraded: ["isgraded", "graded", "slabbed"],
    gradeCompany: ["gradecompany", "gradingcompany", "grader", "psa", "bgs", "cgc"],
    gradeValue: ["gradevalue", "gradenum", "gradescore"],
    notes: ["notes", "comments", "description", "memo"],
  };

  for (const header of headers) {
    const norm = normalize(header);
    let matched = false;
    for (const [field, aliases] of Object.entries(fieldAliases)) {
      if (aliases.includes(norm)) {
        mapping[header] = field;
        matched = true;
        break;
      }
    }
    if (!matched) mapping[header] = "skip";
  }

  return mapping;
}

function buildRows(parsed: ParsedData, mapping: ColumnMapping): Record<string, string>[] {
  return parsed.rows.map((row) => {
    const out: Record<string, string> = {};
    for (const [csvCol, targetField] of Object.entries(mapping)) {
      if (targetField === "skip") continue;
      const val = row[csvCol]?.trim() ?? "";
      if (val) out[targetField] = val;
    }
    return out;
  });
}

function downloadTemplate() {
  const blob = new Blob([TEMPLATE_CSV], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "tcg-vault-import-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function ImportPage() {
  const [, navigate] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedData | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [isDragging, setIsDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);

  const importMutation = trpc.cards.importCsv.useMutation();
  const utils = trpc.useUtils();

  function handleFile(file: File) {
    if (!file.name.endsWith(".csv") && file.type !== "text/csv") {
      toast.error("Please upload a CSV file");
      return;
    }
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? [];
        const rows = results.data as Record<string, string>[];
        setParsed({ headers, rows });
        setMapping(autoMap(headers));
        setResult(null);
      },
      error: (err) => toast.error(`CSV parse error: ${err.message}`),
    });
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);

  async function handleImport() {
    if (!parsed) return;
    const rows = buildRows(parsed, mapping);
    const validRows = rows.filter((r) => r.name);

    if (validRows.length === 0) {
      toast.error("No valid rows found. Make sure the 'Card Name' column is mapped.");
      return;
    }

    setImporting(true);
    try {
      // Normalize category and status values
      const validCats = ["pokemon", "soccer", "basketball", "football", "other"];
        const validStatuses = ["collection", "wishlist", "for_sale", "sold", "traded"];
        const validConditions = ["raw", "poor", "fair", "good", "very_good", "excellent", "near_mint", "mint", "gem_mint"];

      const normalized = validRows.map((row) => {
        const cat = row.category?.toLowerCase().trim();
        return {
          ...row,
          name: row.name as string,
          category: (validCats.includes(cat) ? cat : "other") as any,
          status: (validStatuses.includes(row.status?.toLowerCase()) ? row.status?.toLowerCase() : "collection") as any,
          condition: (validConditions.includes(row.condition?.toLowerCase().replace(/ /g, "_")) ? row.condition?.toLowerCase().replace(/ /g, "_") : "near_mint") as any,
        };
      });

      const res = await importMutation.mutateAsync({ rows: normalized });
      setResult(res);
      await utils.cards.list.invalidate();
      await utils.cards.stats.invalidate();
      if (res.imported > 0) {
        toast.success(`Successfully imported ${res.imported} card${res.imported !== 1 ? "s" : ""}!`);
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Import failed");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="container py-4 pb-8 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/collection")}
          className="w-8 h-8 rounded-full bg-card border border-border/50 flex items-center justify-center"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-foreground">Bulk Import</h1>
          <p className="text-xs text-muted-foreground">Import cards from a CSV file</p>
        </div>
      </div>

      {/* Template download */}
      <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 flex items-start gap-3">
        <FileText className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">Download Template</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Use our CSV template to format your data correctly. All columns except <strong>name</strong> are optional.
          </p>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-xs flex-shrink-0 gap-1.5 border-primary/30" onClick={downloadTemplate}>
          <Download className="w-3.5 h-3.5" /> Template
        </Button>
      </div>

      {/* Drop zone */}
      {!parsed && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all",
            isDragging ? "border-primary bg-primary/10" : "border-border/50 bg-card hover:border-primary/50 hover:bg-primary/5"
          )}
        >
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Upload className="w-7 h-7 text-primary" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground">Drop your CSV here</p>
            <p className="text-xs text-muted-foreground mt-1">or tap to browse files</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>
      )}

      {/* Column mapping */}
      {parsed && !result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">Map Columns</p>
              <p className="text-xs text-muted-foreground">{parsed.rows.length} rows detected · Map each CSV column to a card field</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-muted-foreground"
              onClick={() => { setParsed(null); setMapping({}); }}
            >
              Change file
            </Button>
          </div>

          <div className="bg-card border border-border/50 rounded-xl divide-y divide-border/30">
            {parsed.headers.map((header) => (
              <div key={header} className="flex items-center justify-between px-4 py-3 gap-3">
                <span className="text-xs font-mono text-muted-foreground truncate max-w-[40%]">{header}</span>
                <Select
                  value={mapping[header] ?? "skip"}
                  onValueChange={(val) => setMapping((prev) => ({ ...prev, [header]: val }))}
                >
                  <SelectTrigger className="h-8 text-xs bg-background border-border/50 w-48 flex-shrink-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TARGET_FIELDS.map((f) => (
                      <SelectItem key={f.key} value={f.key} className="text-xs">
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>

          {/* Preview */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Preview (first 3 rows)</p>
            <div className="overflow-x-auto rounded-xl border border-border/50">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/30">
                    {parsed.headers
                      .filter((h) => mapping[h] !== "skip")
                      .map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium text-muted-foreground whitespace-nowrap">
                          {TARGET_FIELDS.find((f) => f.key === mapping[h])?.label ?? mapping[h]}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {parsed.rows.slice(0, 3).map((row, i) => (
                    <tr key={i} className="border-t border-border/30">
                      {parsed.headers
                        .filter((h) => mapping[h] !== "skip")
                        .map((h) => (
                          <td key={h} className="px-3 py-2 text-foreground/80 whitespace-nowrap max-w-[120px] truncate">
                            {row[h] ?? ""}
                          </td>
                        ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Button
            className="w-full h-11 font-semibold gap-2"
            onClick={handleImport}
            disabled={importing}
          >
            {importing ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Importing {parsed.rows.length} cards...</>
            ) : (
              <><Upload className="w-4 h-4" /> Import {parsed.rows.length} Cards</>
            )}
          </Button>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="space-y-4">
          <div className={cn(
            "rounded-2xl p-5 border flex items-start gap-4",
            result.imported > 0 ? "bg-emerald-500/10 border-emerald-500/20" : "bg-red-500/10 border-red-500/20"
          )}>
            {result.imported > 0 ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-sm font-semibold text-foreground">
                {result.imported > 0 ? "Import Complete!" : "Import Failed"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {result.imported} imported · {result.skipped} skipped
              </p>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div className="bg-card border border-border/50 rounded-xl p-4 space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Errors</p>
              {result.errors.slice(0, 10).map((err, i) => (
                <p key={i} className="text-xs text-red-400">{err}</p>
              ))}
              {result.errors.length > 10 && (
                <p className="text-xs text-muted-foreground">...and {result.errors.length - 10} more</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="h-11" onClick={() => { setParsed(null); setMapping({}); setResult(null); }}>
              Import More
            </Button>
            <Button className="h-11" onClick={() => navigate("/collection")}>
              View Collection
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
