/**
 * CardFormPage — simplified two-step flow
 *
 * NEW CARD:
 *   Step 1 — Scan or enter manually
 *     • Big AI scan button (camera)
 *     • "Enter manually" fallback link
 *   Step 2 — Review draft & approve
 *     • Shows AI-filled fields (editable)
 *     • Minimal required fields only
 *     • Approve → saves card
 *
 * EDIT CARD:
 *   Goes straight to the full edit form (no scan step)
 */

import { trpc } from "@/lib/trpc";
import { useCurrency } from "@/contexts/CurrencyContext";
import {
  CARD_CATEGORIES,
  CARD_CONDITIONS,
  GRADE_COMPANIES,
  PLATFORMS,
} from "@shared/types";
import type { Card } from "@shared/types";
import { useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "wouter";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Camera,
  X,
  Loader2,
  ShoppingCart,
  Package,
  ArrowLeftRight,
  Gift,
  HelpCircle,
  CheckCircle2,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  Edit3,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type CardCategory = "pokemon" | "soccer" | "basketball" | "football" | "other";

type FormState = {
  id?: number;
  name?: string;
  category?: string;
  sport?: string | null;
  player?: string | null;
  team?: string | null;
  year?: string | null;
  setName?: string | null;
  cardNumber?: string | null;
  parallel?: string | null;
  serialNumber?: string | null;
  isRookie?: boolean;
  isAutograph?: boolean;
  isPatch?: boolean;
  isGraded?: boolean;
  gradeCompany?: string | null;
  gradeValue?: string | null;
  certNumber?: string | null;
  condition?: string;
  purchasePrice?: string | null;
  currentValue?: string | null;
  imageUrl?: string | null;
  imageKey?: string | null;
  imageBackUrl?: string | null;
  imageBackKey?: string | null;
  notes?: string | null;
  status?: string;
};

type AcquisitionState = {
  method: string;
  price: string;
  platform: string;
  seller: string;
  productName: string;
  tradedFor: string;
  tradeCounterparty: string;
  date: string;
  notes: string;
};

const ACQUISITION_OPTIONS = [
  { value: "bought",  label: "Bought",       icon: ShoppingCart },
  { value: "pulled",  label: "Pulled",        icon: Package },
  { value: "trade",   label: "Trade",         icon: ArrowLeftRight },
  { value: "gift",    label: "Gift",          icon: Gift },
  { value: "other",   label: "Other",         icon: HelpCircle },
];

const DEFAULT_FORM: FormState = {
  category: "pokemon",
  status: "collection",
  condition: "near_mint",
  isRookie: false,
  isAutograph: false,
  isPatch: false,
  isGraded: false,
};

const DEFAULT_ACQ: AcquisitionState = {
  method: "bought",
  price: "",
  platform: "",
  seller: "",
  productName: "",
  tradedFor: "",
  tradeCounterparty: "",
  date: new Date().toISOString().split("T")[0],
  notes: "",
};

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CardFormPage() {
  const { id: cardId } = useParams<{ id?: string }>();
  const [, navigate] = useLocation();
  const isNew = !cardId;
  const { symbol: currencySymbol } = useCurrency();

  // Step: "scan" | "draft" | "edit" (edit = full form for existing cards)
  const [step, setStep] = useState<"scan" | "draft" | "edit">(isNew ? "scan" : "edit");

  // Form state
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [acquisition, setAcquisition] = useState<AcquisitionState>(DEFAULT_ACQ);

  // Front image
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  // Back image
  const [imageBackPreview, setImageBackPreview] = useState<string | null>(null);
  const [imageBackFile, setImageBackFile] = useState<File | null>(null);

  // Scan state
  const scanInputRef = useRef<HTMLInputElement>(null);
  const scanBackInputRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  // Pending back image for dual-image scan (set after front scan, before AI call)
  const [pendingBackFile, setPendingBackFile] = useState<File | null>(null);

  // Bulk scan
  const [bulkScanMode, setBulkScanMode] = useState(false);
  const [bulkCount, setBulkCount] = useState(0);

  // Saving
  const [saving, setSaving] = useState(false);

  // Advanced section toggle (in draft/edit)
  const [showAdvanced, setShowAdvanced] = useState(false);

  // tRPC
  const utils = trpc.useUtils();
  const { data: existingCard, isLoading: loadingCard } = trpc.cards.get.useQuery(
    { id: cardId ? parseInt(cardId, 10) : 0 },
    { enabled: !isNew && !!cardId }
  );
  const upsertMutation = trpc.cards.upsert.useMutation();
  const uploadMutation = trpc.cards.uploadImage.useMutation();
  const txUpsertMutation = trpc.cards.transactions.upsert.useMutation();
  const scanMutation = trpc.cards.scanCard.useMutation();

  // Duplicate detection — runs when we have a name and are on the draft step
  const { data: duplicates } = trpc.cards.checkDuplicate.useQuery(
    {
      name: form.name ?? "",
      setName: form.setName ?? null,
      cardNumber: form.cardNumber ?? null,
    },
    {
      enabled: isNew && step === "draft" && !!(form.name && form.name.length > 1),
    }
  );

  // Populate form for edit
  useEffect(() => {
    if (!isNew && existingCard) {
      setForm({
        ...existingCard,
        condition: existingCard.condition ?? "near_mint",
        currentValue: existingCard.currentValue ?? "",
        purchasePrice: existingCard.purchasePrice ?? "",
      } as FormState);
      if (existingCard.imageUrl) setImagePreview(existingCard.imageUrl);
      if ((existingCard as any).imageBackUrl) setImageBackPreview((existingCard as any).imageBackUrl);
    }
  }, [existingCard, isNew]);

  function setF(key: keyof FormState, value: any) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setA(key: keyof AcquisitionState, value: string) {
    setAcquisition((prev) => ({ ...prev, [key]: value }));
  }

  // ── Image handling ──────────────────────────────────────────────────────────
  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  function handleImageBackChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageBackFile(file);
    const reader = new FileReader();
    reader.onload = () => setImageBackPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  // ── AI Scan ─────────────────────────────────────────────────────────────────
  async function handleScanImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Use the scanned image as the card front photo
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
     // Clear back image on new scan
    setImageBackFile(null);
    setImageBackPreview(null);
    setPendingBackFile(null);
    setScanning(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve((r.result as string).split(",")[1]);
        r.onerror = reject;
        r.readAsDataURL(file);
      });

      // Also encode back image if one was selected for dual-image scan
      let backBase64: string | null = null;
      let backMime: string | null = null;
      if (pendingBackFile) {
        backBase64 = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve((r.result as string).split(",")[1]);
          r.onerror = reject;
          r.readAsDataURL(pendingBackFile);
        });
        backMime = pendingBackFile.type;
        // Set back image preview
        setImageBackFile(pendingBackFile);
        const br = new FileReader();
        br.onload = () => setImageBackPreview(br.result as string);
        br.readAsDataURL(pendingBackFile);
      }

      const data = await scanMutation.mutateAsync({
        imageBase64: base64,
        mimeType: file.type,
        ...(backBase64 ? { imageBackBase64: backBase64, imageBackMimeType: backMime } : {}),
      });

      const validCategories = ["pokemon", "soccer", "basketball", "football", "other"];
      const validConditions = ["raw", "poor", "fair", "good", "very_good", "excellent", "near_mint", "mint", "gem_mint"];

      let condition = "near_mint";
      if (data.condition) {
        const c = data.condition.toLowerCase().replace(/ /g, "_");
        if (validConditions.includes(c)) condition = c;
      }

      // ── Pokémon enrichment: look up verified data from local dataset ──────────
      let enriched: {
        setName?: string;
        cardNumber?: string;
        rarity?: string;
        imageUrl?: string;
        enrichedByDb?: boolean;
      } = {};

      const isPokemon =
        (data.category === "pokemon") ||
        (!data.category && data.name && !data.player);

      if (isPokemon && data.name) {
        try {
          const encoded = encodeURIComponent(
            JSON.stringify({
              json: {
                name: data.name,
                number: data.cardNumber ?? null,
                setName: data.setName ?? null,
              },
            })
          );
          const res = await fetch(`/api/trpc/cards.pokemon.lookup?input=${encoded}`);
          const json = await res.json();
          const payload = Array.isArray(json) ? json[0] : json;
          const match = payload?.result?.data?.json;
          if (match?.card) {
            const c = match.card;
            enriched = {
              setName: c.setName,
              cardNumber: `${c.number}/${c.printedTotal}`,
              rarity: c.rarity,
              imageUrl: c.imageLarge || c.imageSmall,
              enrichedByDb: true,
            };
          }
        } catch {
          // enrichment is best-effort — silently ignore
        }
      }

      setForm((prev: FormState) => ({
        ...prev,
        ...(data.name ? { name: data.name } : {}),
        ...(data.category && validCategories.includes(data.category) ? { category: data.category as any } : {}),
        // Prefer enriched (verified) set/number over AI guess
        setName: enriched.setName ?? data.setName ?? prev.setName ?? null,
        cardNumber: enriched.cardNumber ?? data.cardNumber ?? prev.cardNumber ?? null,
        ...(data.year ? { year: data.year } : {}),
        ...(data.player ? { player: data.player } : {}),
        ...(data.team ? { team: data.team } : {}),
        ...(data.parallel ? { parallel: data.parallel } : {}),
        ...(data.serialNumber ? { serialNumber: data.serialNumber } : {}),
        ...(typeof data.isRookie === "boolean" ? { isRookie: data.isRookie } : {}),
        ...(typeof data.isAutograph === "boolean" ? { isAutograph: data.isAutograph } : {}),
        ...(typeof data.isPatch === "boolean" ? { isPatch: data.isPatch } : {}),
        ...(typeof data.isGraded === "boolean" ? { isGraded: data.isGraded } : {}),
        ...(data.gradeCompany ? { gradeCompany: data.gradeCompany } : {}),
        ...(data.gradeValue ? { gradeValue: data.gradeValue } : {}),
        ...(data.certNumber ? { certNumber: data.certNumber } : {}),
        // Use official card image if no user photo was already set
        ...(enriched.imageUrl && !imagePreview ? { imageUrl: enriched.imageUrl } : {}),
        condition,
      }));

      // If enrichment found an official image and no user photo exists, show it as preview
      if (enriched.imageUrl && !imagePreview) {
        setImagePreview(enriched.imageUrl);
      }

      const enrichNote = enriched.enrichedByDb ? " (verified via Pokémon TCG database)" : "";
      toast.success(`AI detected: ${data.name ?? "card"}${enrichNote}`);
      // Move to draft review
      setStep("draft");
    } catch (err: any) {
      toast.error(err?.message ?? "Scan failed. Try a clearer photo.");
    } finally {
      setScanning(false);
      if (scanInputRef.current) scanInputRef.current.value = "";
    }
  }

  // ── Scan Back Image (for dual-image scan) ───────────────────────────────────
  function handleScanBackSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingBackFile(file);
    if (scanBackInputRef.current) scanBackInputRef.current.value = "";
  }

  // ── Submit ──────────────────────────────────────────────────────────────────
  async function saveDraft() {
    if (!form.name) {
      toast.error("Card name is required to save a draft");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        id: undefined,
        name: form.name!,
        category: form.category ?? "other",
        sport: form.sport ?? null,
        player: form.player ?? null,
        team: form.team ?? null,
        year: form.year ?? null,
        setName: form.setName ?? null,
        cardNumber: form.cardNumber ?? null,
        parallel: form.parallel ?? null,
        serialNumber: form.serialNumber ?? null,
        isRookie: form.isRookie ?? false,
        isAutograph: form.isAutograph ?? false,
        isPatch: form.isPatch ?? false,
        isGraded: form.isGraded ?? false,
        gradeCompany: form.gradeCompany ?? null,
        gradeValue: form.gradeValue ?? null,
        certNumber: form.certNumber ?? null,
        condition: form.condition ?? "near_mint",
        purchasePrice: null,
        currentValue: null,
        purchaseDate: null,
        imageUrl: form.imageUrl ?? null,
        imageKey: form.imageKey ?? null,
        imageBackUrl: form.imageBackUrl ?? null,
        imageBackKey: form.imageBackKey ?? null,
        notes: form.notes ?? null,
        status: "draft",
      };
      const saved = await upsertMutation.mutateAsync(payload as any);
      await utils.cards.list.invalidate();
      toast.success("Saved as draft — finish it later from the Drafts tab!");
      navigate(`/cards/${saved.id}`);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to save draft");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.category) {
      toast.error("Card name and category are required");
      return;
    }
    setSaving(true);
    try {
      let imageUrl = form.imageUrl ?? null;
      let imageKey = form.imageKey ?? null;
      let imageBackUrl = form.imageBackUrl ?? null;
      let imageBackKey = form.imageBackKey ?? null;

      if (imageFile) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(imageFile);
        });
        const uploaded = await uploadMutation.mutateAsync({
          filename: imageFile.name,
          contentType: imageFile.type,
          dataBase64: base64,
        });
        imageUrl = uploaded.url;
        imageKey = uploaded.key;
      }

      if (imageBackFile) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(imageBackFile);
        });
        const uploaded = await uploadMutation.mutateAsync({
          filename: imageBackFile.name,
          contentType: imageBackFile.type,
          dataBase64: base64,
        });
        imageBackUrl = uploaded.url;
        imageBackKey = uploaded.key;
      }

      let purchasePrice = form.purchasePrice ? String(form.purchasePrice) : null;
      let purchaseDateStr = (form as any).purchaseDateStr || null;

      if (isNew) {
        if (acquisition.method === "bought" || acquisition.method === "pulled") {
          if (acquisition.price) purchasePrice = acquisition.price;
          if (acquisition.date) purchaseDateStr = acquisition.date;
        }
      }

      const payload = {
        id: cardId,
        name: form.name!,
        category: form.category!,
        sport: form.sport ?? null,
        player: form.player ?? null,
        team: form.team ?? null,
        year: form.year ?? null,
        setName: form.setName ?? null,
        cardNumber: form.cardNumber ?? null,
        parallel: form.parallel ?? null,
        serialNumber: form.serialNumber ?? null,
        isRookie: form.isRookie ?? false,
        isAutograph: form.isAutograph ?? false,
        isPatch: form.isPatch ?? false,
        isGraded: form.isGraded ?? false,
        gradeCompany: form.isGraded ? (form.gradeCompany ?? null) : null,
        gradeValue: form.isGraded ? (form.gradeValue ?? null) : null,
        certNumber: form.isGraded ? (form.certNumber ?? null) : null,
        condition: form.condition ?? "near_mint",
        purchasePrice,
        currentValue: form.currentValue ? String(form.currentValue) : null,
        purchaseDate: purchaseDateStr,
        imageUrl,
        imageKey,
        imageBackUrl,
        imageBackKey,
        notes: form.notes ?? null,
        status: form.status ?? "collection",
      };

      const saved = await upsertMutation.mutateAsync(payload as any);

      // Auto-create transaction for new cards
      if (isNew && saved) {
        const { method } = acquisition;
        if (method === "bought") {
          const txNotes = [acquisition.notes, acquisition.seller ? `Seller: ${acquisition.seller}` : null].filter(Boolean).join(" · ");
          await txUpsertMutation.mutateAsync({
            cardId: saved.id,
            type: "buy",
            price: acquisition.price || null,
            platform: acquisition.platform || null,
            counterparty: acquisition.seller || null,
            notes: txNotes || null,
            transactionDate: acquisition.date || null,
          });
        } else if (method === "pulled") {
          const txNotes = [
            acquisition.productName ? `Pulled from: ${acquisition.productName}` : null,
            acquisition.price ? `Pack/box cost: ${currencySymbol}${acquisition.price}` : null,
            acquisition.notes,
          ].filter(Boolean).join(" · ");
          await txUpsertMutation.mutateAsync({
            cardId: saved.id,
            type: "buy",
            price: acquisition.price || null,
            platform: null,
            counterparty: null,
            notes: txNotes || "Pulled from pack/box",
            transactionDate: acquisition.date || null,
          });
        } else if (method === "trade") {
          const txNotes = [acquisition.tradedFor ? `Traded: ${acquisition.tradedFor}` : null, acquisition.notes].filter(Boolean).join(" · ");
          await txUpsertMutation.mutateAsync({
            cardId: saved.id,
            type: "trade",
            price: null,
            platform: acquisition.platform || null,
            counterparty: acquisition.tradeCounterparty || null,
            notes: txNotes || "Received in trade",
            transactionDate: acquisition.date || null,
          });
        } else if (method === "gift") {
          await txUpsertMutation.mutateAsync({
            cardId: saved.id,
            type: "buy",
            price: "0",
            platform: null,
            counterparty: acquisition.seller || null,
            notes: [acquisition.notes || "Received as gift"].filter(Boolean).join(" · "),
            transactionDate: acquisition.date || null,
          });
        }
      }

      await utils.cards.list.invalidate();
      await utils.cards.stats.invalidate();
      await utils.cards.transactions.list.invalidate();

      if (isNew && bulkScanMode) {
        setBulkCount((c) => c + 1);
        setForm(DEFAULT_FORM);
        setAcquisition(DEFAULT_ACQ);
        setImagePreview(null);
        setImageFile(null);
        setStep("scan");
        toast.success(`Card saved! Scan the next one.`);
        setTimeout(() => scanInputRef.current?.click(), 300);
      } else {
        toast.success(isNew ? "Card added to vault!" : "Card updated!");
        navigate(`/cards/${saved.id}`);
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to save card");
    } finally {
      setSaving(false);
    }
  }

  // ── Loading state for edit ──────────────────────────────────────────────────
  if (!isNew && loadingCard) {
    return (
      <div className="container py-4 space-y-4">
        <Skeleton className="h-8 w-1/2" />
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}
      </div>
    );
  }

  const currentCategory = (form.category ?? "pokemon") as CardCategory;

  // ══════════════════════════════════════════════════════════════════════════════
  // STEP 1 — SCAN
  // ══════════════════════════════════════════════════════════════════════════════
  if (step === "scan") {
    return (
      <div className="container py-4 pb-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            type="button"
            onClick={() => navigate(-1 as any)}
            className="w-8 h-8 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-[18px] font-bold text-gray-900">Add Card</h1>
            <p className="text-xs text-gray-400">Scan or enter manually</p>
          </div>
        </div>

        {/* Hidden scan input (front) */}
        <input
          ref={scanInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleScanImage}
        />
        {/* Hidden scan input (back) */}
        <input
          ref={scanBackInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleScanBackSelect}
        />

        {/* AI Scan hero */}
        <button
          type="button"
          onClick={() => scanInputRef.current?.click()}
          disabled={scanning}
          className={cn(
            "relative w-full rounded-2xl overflow-hidden transition-all mb-4",
            "bg-gradient-to-br from-green-700 to-green-900",
            "shadow-lg shadow-green-900/30",
            scanning ? "opacity-80" : "hover:shadow-xl hover:shadow-green-900/40 active:scale-[0.99]"
          )}
        >
          {!scanning && (
            <span className="absolute inset-0 rounded-2xl animate-ping bg-green-600 opacity-10" />
          )}
          <div className="relative flex items-center gap-4 px-6 py-6">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
              {scanning ? (
                <Loader2 className="w-7 h-7 text-white animate-spin" />
              ) : (
                <Sparkles className="w-7 h-7 text-yellow-300" />
              )}
            </div>
            <div className="text-left flex-1">
              <p className="text-white font-bold text-lg leading-tight">
                {scanning ? "Reading card…" : "Scan Card with AI"}
              </p>
              <p className="text-green-200 text-sm mt-1">
                {scanning ? "This takes a few seconds" : "Point your camera at any card — AI fills everything in"}
              </p>
            </div>
          </div>
        </button>

        {/* Bulk scan toggle */}
        <div className="flex items-center justify-between px-1 mb-6">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-xs text-gray-500">Bulk Scan Mode</span>
            {bulkScanMode && bulkCount > 0 && (
              <span className="text-[10px] font-semibold bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">
                {bulkCount} added
              </span>
            )}
          </div>
          <Switch
            checked={bulkScanMode}
            onCheckedChange={setBulkScanMode}
            className="scale-75"
          />
        </div>

        {/* Also scan back (optional, for graded slabs) */}
        <div className="flex items-center justify-between px-1 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Also scan back</span>
            <span className="text-[10px] text-gray-400">(helps read cert #)</span>
            {pendingBackFile && (
              <span className="text-[10px] font-semibold bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                ✓ back ready
                <button type="button" className="ml-0.5 text-green-500 hover:text-green-700" onClick={() => setPendingBackFile(null)}>×</button>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => scanBackInputRef.current?.click()}
            className="text-xs px-2.5 py-1 rounded-lg border border-gray-200 bg-white text-gray-600 hover:border-green-400 hover:text-green-700 transition-colors"
          >
            {pendingBackFile ? "Change" : "Add"}
          </button>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 h-px bg-gray-100" />
          <span className="text-xs text-gray-400">or</span>
          <div className="flex-1 h-px bg-gray-100" />
        </div>

        {/* Manual entry fallback */}
        <button
          type="button"
          onClick={() => setStep("draft")}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-medium hover:border-gray-300 hover:bg-gray-50 transition-colors"
        >
          <Edit3 className="w-4 h-4 text-gray-400" />
          Enter manually
        </button>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // STEP 2 — DRAFT REVIEW (new cards after scan or manual entry)
  // ══════════════════════════════════════════════════════════════════════════════
  if (step === "draft") {
    return (
      <div className="container py-4 pb-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => setStep("scan")}
            className="w-8 h-8 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1">
            <h1 className="text-[18px] font-bold text-gray-900">Review Card</h1>
            <p className="text-xs text-gray-400">Check the details and approve</p>
          </div>
          {/* Scan again */}
          <button
            type="button"
            onClick={() => {
              setStep("scan");
              setTimeout(() => scanInputRef.current?.click(), 100);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-semibold hover:bg-green-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Re-scan
          </button>
        </div>

        {/* Duplicate warning banner */}
        {isNew && duplicates && duplicates.length > 0 && (
          <div className="mb-4 flex items-start gap-3 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3">
            <span className="text-yellow-500 text-base mt-0.5">⚠️</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-yellow-800 mb-1">Possible duplicate</p>
              <p className="text-[11px] text-yellow-700">
                You already have {duplicates.length === 1 ? "a card" : `${duplicates.length} cards`} named <strong>{duplicates[0].name}</strong>
                {duplicates[0].setName ? ` from ${duplicates[0].setName}` : ""} in your collection.
              </p>
              <div className="flex gap-2 mt-2">
                {duplicates.slice(0, 2).map((d) => (
                  <a
                    key={d.id}
                    href={`/cards/${d.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] font-medium text-yellow-700 underline underline-offset-2 hover:text-yellow-900"
                  >
                    View existing
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Card photo preview (if scanned) */}
        {imagePreview && (
          <div className="flex justify-center mb-6">
            <div className="relative w-32 h-44 rounded-xl overflow-hidden shadow-md border border-gray-100">
              <img src={imagePreview} alt="Card" className="w-full h-full object-cover" />
              <button
                type="button"
                className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/60 rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
                onClick={() => { setImagePreview(null); setImageFile(null); setF("imageUrl", null); }}
              >
                <X className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* ── Core fields ── */}
          <section className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Category *</Label>
              <Select value={form.category} onValueChange={(v) => setF("category", v)}>
                <SelectTrigger className="bg-white border-gray-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CARD_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.emoji} {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Card Name *</Label>
              <Input
                value={form.name ?? ""}
                onChange={(e) => setF("name", e.target.value)}
                placeholder={currentCategory === "pokemon" ? "e.g. Charizard" : "e.g. Messi Topps Chrome"}
                className="bg-white border-gray-100 focus:border-green-600 focus:ring-green-600"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">Set</Label>
                <Input
                  value={form.setName ?? ""}
                  onChange={(e) => setF("setName", e.target.value)}
                  placeholder="e.g. Base Set"
                  className="bg-white border-gray-100 focus:border-green-600"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">Year</Label>
                <Input
                  value={form.year ?? ""}
                  onChange={(e) => setF("year", e.target.value)}
                  placeholder="e.g. 1999"
                  className="bg-white border-gray-100 focus:border-green-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">Card #</Label>
                <Input
                  value={form.cardNumber ?? ""}
                  onChange={(e) => setF("cardNumber", e.target.value)}
                  placeholder="e.g. 4/102"
                  className="bg-white border-gray-100 focus:border-green-600"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">Numbered Card</Label>
                <Input
                  value={form.serialNumber ?? ""}
                  onChange={(e) => setF("serialNumber", e.target.value)}
                  placeholder="e.g. 1/10"
                  className="bg-white border-gray-100 focus:border-green-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Parallel / Insert</Label>
              <Input
                value={form.parallel ?? ""}
                onChange={(e) => setF("parallel", e.target.value)}
                placeholder="e.g. Refractor, Gold, Holo"
                className="bg-white border-gray-100 focus:border-green-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-gray-100 bg-white">
                <Label className="text-xs text-gray-600">Autograph</Label>
                <Switch checked={form.isAutograph ?? false} onCheckedChange={(v) => setF("isAutograph", v)} />
              </div>
              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-gray-100 bg-white">
                <Label className="text-xs text-gray-600">Rookie</Label>
                <Switch checked={form.isRookie ?? false} onCheckedChange={(v) => setF("isRookie", v)} />
              </div>
            </div>

            {currentCategory !== "pokemon" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Player</Label>
                  <Input value={form.player ?? ""} onChange={(e) => setF("player", e.target.value)} placeholder="e.g. Messi" className="bg-white border-gray-100 focus:border-green-600" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Team</Label>
                  <Input value={form.team ?? ""} onChange={(e) => setF("team", e.target.value)} placeholder="e.g. Barcelona" className="bg-white border-gray-100 focus:border-green-600" />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Condition</Label>
              <Select value={form.condition} onValueChange={(v) => setF("condition", v)}>
                <SelectTrigger className="bg-white border-gray-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CARD_CONDITIONS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </section>

          {/* ── Grading (if graded) ── */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-gray-600">Graded card?</Label>
              <Switch
                checked={form.isGraded ?? false}
                onCheckedChange={(v) => setF("isGraded", v)}
              />
            </div>

            {form.isGraded && (
              <div className="space-y-3 pl-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-gray-600">Grading Co.</Label>
                    <Select value={form.gradeCompany ?? ""} onValueChange={(v) => setF("gradeCompany", v)}>
                      <SelectTrigger className="bg-white border-gray-100 h-9">
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        {GRADE_COMPANIES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-gray-600">Grade</Label>
                    <Input
                      value={form.gradeValue ?? ""}
                      onChange={(e) => setF("gradeValue", e.target.value)}
                      placeholder="e.g. 9, 10"
                      className="bg-white border-gray-100 h-9 focus:border-green-600"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Cert Number</Label>
                  <Input
                    value={form.certNumber ?? ""}
                    onChange={(e) => setF("certNumber", e.target.value)}
                    placeholder="e.g. 12345678"
                    className="bg-white border-gray-100 h-9 focus:border-green-600"
                  />
                </div>
              </div>
            )}
          </section>

          {/* ── Acquisition ── */}
          <section className="space-y-3">
            <h2 className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">How did you get it?</h2>
            <div className="grid grid-cols-5 gap-1.5">
              {ACQUISITION_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = acquisition.method === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setA("method", opt.value)}
                    className={cn(
                      "flex flex-col items-center gap-1 py-2.5 rounded-xl border text-[10px] font-medium transition-all",
                      active
                        ? "bg-green-700 border-green-700 text-white shadow-sm"
                        : "bg-white border-gray-100 text-gray-500 hover:border-gray-200"
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {(acquisition.method === "bought") && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Price Paid ({currencySymbol})</Label>
                  <Input type="number" step="0.01" min="0" value={acquisition.price} onChange={(e) => setA("price", e.target.value)} placeholder="0.00" className="bg-white border-gray-100 h-9" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Date</Label>
                  <Input type="date" value={acquisition.date} onChange={(e) => setA("date", e.target.value)} className="bg-white border-gray-100 h-9" />
                </div>
              </div>
            )}

            {acquisition.method === "pulled" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Pack / Box Cost ({currencySymbol})</Label>
                  <Input type="number" step="0.01" min="0" value={acquisition.price} onChange={(e) => setA("price", e.target.value)} placeholder="0.00" className="bg-white border-gray-100 h-9" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Date</Label>
                  <Input type="date" value={acquisition.date} onChange={(e) => setA("date", e.target.value)} className="bg-white border-gray-100 h-9" />
                </div>
              </div>
            )}

            {acquisition.method === "trade" && (
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">What did you trade away?</Label>
                <Input value={acquisition.tradedFor} onChange={(e) => setA("tradedFor", e.target.value)} placeholder="e.g. 2020 Prizm Messi Silver" className="bg-white border-gray-100 h-9" />
              </div>
            )}
          </section>

          {/* ── Advanced (collapsed by default) ── */}
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex items-center gap-2 text-xs text-gray-400 hover:text-gray-600 transition-colors w-full"
          >
            {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {showAdvanced ? "Hide advanced fields" : "Show advanced fields"}
          </button>

          {showAdvanced && (
            <section className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Card #</Label>
                  <Input value={form.cardNumber ?? ""} onChange={(e) => setF("cardNumber", e.target.value)} placeholder="e.g. 4" className="bg-white border-gray-100 focus:border-green-600" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Parallel / Variant</Label>
                  <Input value={form.parallel ?? ""} onChange={(e) => setF("parallel", e.target.value)} placeholder="e.g. Gold Refractor" className="bg-white border-gray-100 focus:border-green-600" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Numbered Card (e.g. 42/100)</Label>
                  <Input value={form.serialNumber ?? ""} onChange={(e) => setF("serialNumber", e.target.value)} placeholder="e.g. 42/100" className="bg-white border-gray-100 focus:border-green-600" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Purchase Price ({currencySymbol})</Label>
                  <Input type="number" step="0.01" min="0" value={form.purchasePrice ?? ""} onChange={(e) => setF("purchasePrice", e.target.value)} placeholder="0.00" className="bg-white border-gray-100 focus:border-green-600" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "isRookie", label: "Rookie" },
                  { key: "isAutograph", label: "Auto" },
                  { key: "isPatch", label: "Patch" },
                ].map(({ key, label }) => (
                  <div key={key} className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-gray-100 bg-white">
                    <span className="text-xs text-gray-600">{label}</span>
                    <Switch
                      checked={(form as any)[key] ?? false}
                      onCheckedChange={(v) => setF(key as keyof FormState, v)}
                      className="scale-75"
                    />
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">Notes</Label>
                <Textarea
                  value={form.notes ?? ""}
                  onChange={(e) => setF("notes", e.target.value)}
                  placeholder="Any extra details..."
                  className="bg-white border-gray-100 focus:border-green-600 resize-none"
                  rows={2}
                />
              </div>

              {/* Photo upload in advanced — Front + Back */}
              <div className="space-y-3">
                <Label className="text-xs text-gray-600">Card Photos</Label>
                <div className="grid grid-cols-2 gap-3">
                  {/* Front */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">Front</span>
                    {imagePreview ? (
                      <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden border border-gray-100 shadow-sm">
                        <img src={imagePreview} alt="Front" className="w-full h-full object-cover" />
                        <button type="button" className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center" onClick={() => { setImagePreview(null); setImageFile(null); setF("imageUrl", null); }}>
                          <X className="w-3 h-3 text-white" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full aspect-[2/3] rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors">
                        <Camera className="w-6 h-6 text-gray-300 mb-1" />
                        <span className="text-[10px] text-gray-400">Add front</span>
                        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
                      </label>
                    )}
                  </div>
                  {/* Back */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">Back</span>
                    {imageBackPreview ? (
                      <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden border border-gray-100 shadow-sm">
                        <img src={imageBackPreview} alt="Back" className="w-full h-full object-cover" />
                        <button type="button" className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center" onClick={() => { setImageBackPreview(null); setImageBackFile(null); setF("imageBackUrl", null); }}>
                          <X className="w-3 h-3 text-white" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full aspect-[2/3] rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors">
                        <Camera className="w-6 h-6 text-gray-300 mb-1" />
                        <span className="text-[10px] text-gray-400">Add back</span>
                        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageBackChange} />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ── Action buttons ── */}
          <div className="flex gap-3">
            <Button
              type="button"
              disabled={saving || !form.name}
              onClick={saveDraft}
              variant="outline"
              className="flex-1 h-12 border-gray-200 text-gray-600 font-medium rounded-xl text-sm"
            >
              {saving ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving…</>
              ) : (
                <>Save as Draft</>
              )}
            </Button>
            <Button
              type="submit"
              disabled={saving || !form.name}
              className="flex-[2] h-12 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-xl text-base shadow-sm"
            >
              {saving ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving…</>
              ) : (
                <><CheckCircle2 className="w-4 h-4 mr-2" /> Approve & Add to Vault</>
              )}
            </Button>
          </div>
        </form>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // EDIT MODE — full form for existing cards
  // ══════════════════════════════════════════════════════════════════════════════
  return (
    <div className="container py-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1 as any)}
          className="w-8 h-8 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-[18px] font-bold text-gray-900">Edit Card</h1>
        </div>
      </div>

      {/* Card photos — Front + Back */}
      <div className="mb-6">
        <p className="text-xs text-gray-500 mb-2">Card Photos</p>
        <div className="grid grid-cols-2 gap-3">
          {/* Front */}
          <div className="space-y-1.5">
            <span className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">Front</span>
            {imagePreview ? (
              <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden border border-gray-100 shadow-sm">
                <img src={imagePreview} alt="Front" className="w-full h-full object-cover" />
                <button type="button" className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center" onClick={() => { setImagePreview(null); setImageFile(null); setF("imageUrl", null); }}>
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full aspect-[2/3] rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors">
                <Camera className="w-6 h-6 text-gray-300 mb-1" />
                <span className="text-[10px] text-gray-400">Add front</span>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
              </label>
            )}
          </div>
          {/* Back */}
          <div className="space-y-1.5">
            <span className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">Back</span>
            {imageBackPreview ? (
              <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden border border-gray-100 shadow-sm">
                <img src={imageBackPreview} alt="Back" className="w-full h-full object-cover" />
                <button type="button" className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center" onClick={() => { setImageBackPreview(null); setImageBackFile(null); setF("imageBackUrl", null); }}>
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full aspect-[2/3] rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors">
                <Camera className="w-6 h-6 text-gray-300 mb-1" />
                <span className="text-[10px] text-gray-400">Add back</span>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageBackChange} />
              </label>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Category */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-600">Category *</Label>
          <Select value={form.category} onValueChange={(v) => setF("category", v)}>
            <SelectTrigger className="bg-white border-gray-100">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CARD_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.emoji} {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Name */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-600">Card Name *</Label>
          <Input
            value={form.name ?? ""}
            onChange={(e) => setF("name", e.target.value)}
            placeholder={currentCategory === "pokemon" ? "e.g. Charizard" : "e.g. Messi Topps Chrome"}
            className="bg-white border-gray-100 focus:border-green-600 focus:ring-green-600"
            required
          />
        </div>

        {currentCategory !== "pokemon" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Player</Label>
              <Input value={form.player ?? ""} onChange={(e) => setF("player", e.target.value)} placeholder="e.g. Messi" className="bg-white border-gray-100 focus:border-green-600" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Team</Label>
              <Input value={form.team ?? ""} onChange={(e) => setF("team", e.target.value)} placeholder="e.g. Barcelona" className="bg-white border-gray-100 focus:border-green-600" />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-600">Year</Label>
            <Input value={form.year ?? ""} onChange={(e) => setF("year", e.target.value)} placeholder="e.g. 2023" className="bg-white border-gray-100 focus:border-green-600" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-600">Card #</Label>
            <Input value={form.cardNumber ?? ""} onChange={(e) => setF("cardNumber", e.target.value)} placeholder="e.g. 4" className="bg-white border-gray-100 focus:border-green-600" />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-gray-600">Set Name</Label>
          <Input value={form.setName ?? ""} onChange={(e) => setF("setName", e.target.value)} placeholder={currentCategory === "pokemon" ? "e.g. Base Set" : "e.g. Topps Chrome"} className="bg-white border-gray-100 focus:border-green-600" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-600">Parallel / Variant</Label>
            <Input value={form.parallel ?? ""} onChange={(e) => setF("parallel", e.target.value)} placeholder="e.g. Gold Refractor" className="bg-white border-gray-100 focus:border-green-600" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-600">Numbered Card (e.g. 42/100)</Label>
            <Input value={form.serialNumber ?? ""} onChange={(e) => setF("serialNumber", e.target.value)} placeholder="e.g. 42/100" className="bg-white border-gray-100 focus:border-green-600" />
          </div>
        </div>

        {/* Condition */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-600">Condition</Label>
          <Select value={form.condition} onValueChange={(v) => setF("condition", v)}>
            <SelectTrigger className="bg-white border-gray-100">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CARD_CONDITIONS.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Attributes */}
        <section className="space-y-3">
          <h2 className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Attributes</h2>
          <div className="grid grid-cols-3 gap-2">
            {[
              { key: "isRookie", label: "Rookie" },
              { key: "isAutograph", label: "Auto" },
              { key: "isPatch", label: "Patch" },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-gray-100 bg-white">
                <span className="text-xs text-gray-600">{label}</span>
                <Switch
                  checked={(form as any)[key] ?? false}
                  onCheckedChange={(v) => setF(key as keyof FormState, v)}
                  className="scale-75"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Grading */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-gray-600">Graded card?</Label>
            <Switch
              checked={form.isGraded ?? false}
              onCheckedChange={(v) => setF("isGraded", v)}
            />
          </div>
          {form.isGraded && (
            <div className="space-y-3 pl-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Grading Co.</Label>
                  <Select value={form.gradeCompany ?? ""} onValueChange={(v) => setF("gradeCompany", v)}>
                    <SelectTrigger className="bg-white border-gray-100 h-9">
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      {GRADE_COMPANIES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Grade</Label>
                  <Input value={form.gradeValue ?? ""} onChange={(e) => setF("gradeValue", e.target.value)} placeholder="e.g. 9, 10" className="bg-white border-gray-100 h-9 focus:border-green-600" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">Cert Number</Label>
                <Input value={form.certNumber ?? ""} onChange={(e) => setF("certNumber", e.target.value)} placeholder="e.g. 12345678" className="bg-white border-gray-100 h-9 focus:border-green-600" />
              </div>
            </div>
          )}
        </section>

        {/* Values */}
        <section className="space-y-3">
          <h2 className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Values</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Purchase Price ({currencySymbol})</Label>
              <Input type="number" step="0.01" min="0" value={form.purchasePrice ?? ""} onChange={(e) => setF("purchasePrice", e.target.value)} placeholder="0.00" className="bg-white border-gray-100 focus:border-green-600" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Current Value ({currencySymbol})</Label>
              <Input type="number" step="0.01" min="0" value={form.currentValue ?? ""} onChange={(e) => setF("currentValue", e.target.value)} placeholder="0.00" className="bg-white border-gray-100 focus:border-green-600" />
            </div>
          </div>
        </section>

        {/* Status */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-600">Status</Label>
          <Select value={form.status ?? "collection"} onValueChange={(v) => setF("status", v)}>
            <SelectTrigger className="bg-white border-gray-100">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="collection">In Collection</SelectItem>
              <SelectItem value="for_sale">For Sale</SelectItem>
              <SelectItem value="sold">Sold</SelectItem>
              <SelectItem value="wishlist">Wishlist</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-600">Notes</Label>
          <Textarea
            value={form.notes ?? ""}
            onChange={(e) => setF("notes", e.target.value)}
            placeholder="Any extra details..."
            className="bg-white border-gray-100 focus:border-green-600 resize-none"
            rows={2}
          />
        </div>

        <Button
          type="submit"
          disabled={saving}
          className="w-full h-12 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-xl text-base shadow-sm"
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving…</>
          ) : (
            "Save Changes"
          )}
        </Button>
      </form>
    </div>
  );
}
