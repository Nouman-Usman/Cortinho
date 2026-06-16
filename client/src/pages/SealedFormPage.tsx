import { useState, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowLeft, Camera, Package, Trash2 } from "lucide-react";
import { CARD_CATEGORIES } from "@shared/types";
import { useCurrency } from "@/contexts/CurrencyContext";

const PRODUCT_TYPES = [
  "Booster Box",
  "Elite Trainer Box (ETB)",
  "Blister Pack",
  "Booster Bundle",
  "Collection Box",
  "Tin",
  "Starter Deck",
  "Theme Deck",
  "Other",
];

export default function SealedFormPage() {
  const { id } = useParams<{ id?: string }>();
  const editId = id ? parseInt(id, 10) : undefined;
  const [, navigate] = useLocation();
  const { format: fmt } = useCurrency();

  // Load existing product for edit
  const { data: existing } = trpc.sealed.get.useQuery(
    { id: editId! },
    { enabled: !!editId }
  );

  const [name, setName] = useState(existing?.name ?? "");
  const [category, setCategory] = useState(existing?.category ?? "pokemon");
  const [setNameVal, setSetNameVal] = useState(existing?.setName ?? "");
  const [year, setYear] = useState(existing?.year ?? "");
  const [productType, setProductType] = useState(existing?.productType ?? "");
  const [language, setLanguage] = useState(existing?.language ?? "");
  const [quantity, setQuantity] = useState(String(existing?.quantity ?? 1));
  const [purchasePrice, setPurchasePrice] = useState(existing?.purchasePrice ? String(existing.purchasePrice) : "");
  const [currentValue, setCurrentValue] = useState(existing?.currentValue ? String(existing.currentValue) : "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [imagePreview, setImagePreview] = useState<string | null>(existing?.imageUrl ?? null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const upsert = trpc.sealed.upsert.useMutation({
    onSuccess: (data) => {
      toast.success(editId ? "Product updated" : "Product added to collection");
      navigate(`/sealed/${data.id}`);
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.sealed.delete.useMutation({
    onSuccess: () => {
      toast.success("Product deleted");
      navigate("/collection");
    },
    onError: (err) => toast.error(err.message),
  });

  // Populate form when existing data loads
  if (existing && !name && existing.name) {
    setName(existing.name);
    setCategory(existing.category);
    setSetNameVal(existing.setName ?? "");
    setYear(existing.year ?? "");
    setProductType(existing.productType ?? "");
    setLanguage(existing.language ?? "");
    setQuantity(String(existing.quantity));
    setPurchasePrice(existing.purchasePrice ? String(existing.purchasePrice) : "");
    setCurrentValue(existing.currentValue ? String(existing.currentValue) : "");
    setNotes(existing.notes ?? "");
    setImagePreview(existing.imageUrl ?? null);
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setImagePreview(result);
      setImageBase64(result);
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { toast.error("Name is required"); return; }
    upsert.mutate({
      id: editId,
      name: name.trim(),
      category: category as any,
      setName: setNameVal.trim() || undefined,
      year: year.trim() || undefined,
      productType: productType.trim() || undefined,
      language: language.trim() || undefined,
      quantity: parseInt(quantity, 10) || 1,
      purchasePrice: purchasePrice ? parseFloat(purchasePrice) : undefined,
      currentValue: currentValue ? parseFloat(currentValue) : undefined,
      notes: notes.trim() || undefined,
      imageBase64: imageBase64 ?? undefined,
      imageUrl: !imageBase64 ? (imagePreview ?? undefined) : undefined,
      imageKey: !imageBase64 ? (existing?.imageKey ?? undefined) : undefined,
    });
  }

  return (
    <div className="container py-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate("/collection")} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
          <ArrowLeft className="w-4 h-4 text-gray-600" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-gray-900">{editId ? "Edit Sealed Product" : "Add Sealed Product"}</h1>
          <p className="text-xs text-gray-500">Booster boxes, ETBs, tins &amp; more</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Image */}
        <div
          className="relative w-full aspect-[4/3] rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer overflow-hidden"
          onClick={() => imageInputRef.current?.click()}
        >
          {imagePreview ? (
            <img src={imagePreview} alt="Product" className="w-full h-full object-contain" />
          ) : (
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <Package className="w-10 h-10" />
              <span className="text-sm">Tap to add photo</span>
            </div>
          )}
          <div className="absolute bottom-3 right-3 w-8 h-8 bg-white rounded-full shadow flex items-center justify-center">
            <Camera className="w-4 h-4 text-gray-600" />
          </div>
          <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
        </div>

        {/* Name */}
        <div className="space-y-1.5">
          <Label htmlFor="name">Product Name *</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Scarlet & Violet Booster Box" />
        </div>

        {/* Category */}
        <div className="space-y-1.5">
          <Label>Category</Label>
          <div className="flex flex-wrap gap-2">
            {CARD_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategory(cat.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                  category === cat.value
                    ? "bg-green-700 text-white border-green-700"
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                }`}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Type */}
        <div className="space-y-1.5">
          <Label htmlFor="productType">Product Type</Label>
          <select
            id="productType"
            value={productType}
            onChange={(e) => setProductType(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
          >
            <option value="">Select type...</option>
            {PRODUCT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Set Name + Year */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="setName">Set Name</Label>
            <Input id="setName" value={setNameVal} onChange={(e) => setSetNameVal(e.target.value)} placeholder="e.g. Scarlet & Violet" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="year">Year</Label>
            <Input id="year" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2024" />
          </div>
        </div>

        {/* Language + Quantity */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="language">Language</Label>
            <Input id="language" value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="English" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quantity">Quantity</Label>
            <Input id="quantity" type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="1" />
          </div>
        </div>

        {/* Prices */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="purchasePrice">Purchase Price</Label>
            <Input id="purchasePrice" type="number" step="0.01" min="0" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} placeholder="0.00" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="currentValue">Current Value</Label>
            <Input id="currentValue" type="number" step="0.01" min="0" value={currentValue} onChange={(e) => setCurrentValue(e.target.value)} placeholder="0.00" />
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any additional notes..." rows={3} />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <Button type="submit" className="flex-1 bg-green-700 hover:bg-green-800 text-white" disabled={upsert.isPending}>
            {upsert.isPending ? "Saving..." : editId ? "Save Changes" : "Add to Collection"}
          </Button>
          {editId && (
            <Button
              type="button"
              variant="outline"
              className="text-red-500 border-red-200 hover:bg-red-50"
              onClick={() => {
                if (confirm("Delete this product?")) deleteMutation.mutate({ id: editId });
              }}
              disabled={deleteMutation.isPending}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
