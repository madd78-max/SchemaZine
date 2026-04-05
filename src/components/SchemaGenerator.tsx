import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Code, 
  Copy, 
  Check, 
  Globe, 
  RefreshCw, 
  Layout, 
  FileText, 
  ShoppingBag, 
  MapPin, 
  UtensilsCrossed, 
  ChevronRight,
  ExternalLink,
  Wand2,
  AlertCircle
} from "lucide-react";

const SCHEMA_TYPES = [
  { id: "Article", icon: FileText, label: "Article / Blog Posting" },
  { id: "Product", icon: ShoppingBag, label: "Product" },
  { id: "LocalBusiness", icon: MapPin, label: "Local Business" },
  { id: "Recipe", icon: UtensilsCrossed, label: "Recipe" },
  { id: "BreadcrumbList", icon: Layout, label: "Breadcrumbs" },
];

export default function SchemaGenerator() {
  const [selectedType, setSelectedType] = useState("Article");
  const [formData, setFormData] = useState<any>({
    headline: "",
    description: "",
    image: "",
    author: "",
    datePublished: new Date().toISOString().split('T')[0],
    url: "",
  });
  const [generatedSchema, setGeneratedSchema] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [wpUrl, setWpUrl] = useState("");
  const [isFetchingWp, setIsFetchingWp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({ ...prev, [name]: value }));
  };

  const generateSchema = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const response = await fetch("/api/schema/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: selectedType, data: formData }),
      });
      const result = await response.json();
      if (result.error) throw new Error(result.error);
      setGeneratedSchema(result.schema);
    } catch (err: any) {
      setError(err.message || "Failed to generate schema");
    } finally {
      setIsGenerating(false);
    }
  };

  const fetchWpMetadata = async () => {
    if (!wpUrl) return;
    setIsFetchingWp(true);
    setError(null);
    try {
      const response = await fetch(`/api/wp/fetch-metadata?url=${encodeURIComponent(wpUrl)}`);
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      
      setFormData({
        headline: data.title || "",
        description: data.description || "",
        image: data.image || "",
        author: data.author || "",
        datePublished: data.datePublished?.split('T')[0] || "",
        url: data.url || "",
      });
    } catch (err: any) {
      setError(err.message || "Failed to fetch WordPress metadata");
    } finally {
      setIsFetchingWp(false);
    }
  };

  const copyToClipboard = () => {
    if (!generatedSchema) return;
    navigator.clipboard.writeText(JSON.stringify(generatedSchema, null, 2));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  useEffect(() => {
    generateSchema();
  }, [selectedType]);

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <header className="text-center space-y-2">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 flex items-center justify-center gap-3">
          <Code className="w-10 h-10 text-indigo-600" />
          Schema & Structured Data Bridge
        </h1>
        <p className="text-gray-500 max-w-2xl mx-auto">
          Generate WordPress-compatible JSON-LD schema markup for your content. 
          Connect your AI to this tool to automate SEO metadata management.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar: Types */}
        <div className="lg:col-span-3 space-y-4">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider px-2">Schema Type</h2>
          <div className="space-y-1">
            {SCHEMA_TYPES.map((type) => (
              <button
                key={type.id}
                onClick={() => setSelectedType(type.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                  selectedType === type.id 
                    ? "bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-200" 
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <type.icon className={`w-5 h-5 ${selectedType === type.id ? "text-indigo-600" : "text-gray-400"}`} />
                <span className="font-medium">{type.label}</span>
              </button>
            ))}
          </div>
          
          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 space-y-2">
            <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
              <Wand2 className="w-4 h-4" />
              AI Integration Tip
            </div>
            <p className="text-xs text-amber-700 leading-relaxed">
              You can ask the AI to "Generate a Product schema for a blue t-shirt" and it will use the MCP bridge to fill this out.
            </p>
          </div>
        </div>

        {/* Main Content: Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl shadow-xl shadow-indigo-100/50 border border-gray-100 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Editor</h2>
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  placeholder="WP Post URL..." 
                  value={wpUrl}
                  onChange={(e) => setWpUrl(e.target.value)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none w-32 md:w-48"
                />
                <button 
                  onClick={fetchWpMetadata}
                  disabled={isFetchingWp || !wpUrl}
                  className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  title="Fetch from WordPress"
                >
                  {isFetchingWp ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-500 ml-1">Headline / Title</label>
                <input
                  name="headline"
                  value={formData.headline}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="Enter title..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-500 ml-1">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                  placeholder="Enter description..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 ml-1">Author</label>
                  <input
                    name="author"
                    value={formData.author}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Author name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 ml-1">Date</label>
                  <input
                    type="date"
                    name="datePublished"
                    value={formData.datePublished}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-500 ml-1">Image URL</label>
                <input
                  name="image"
                  value={formData.image}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-500 ml-1">Canonical URL</label>
                <input
                  name="url"
                  value={formData.url}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="https://example.com/post"
                />
              </div>
            </div>

            <button
              onClick={generateSchema}
              disabled={isGenerating}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2"
            >
              {isGenerating ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
              Generate JSON-LD
            </button>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-xl text-sm flex items-center gap-2 border border-red-100">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Output: JSON-LD */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-gray-900 rounded-3xl shadow-2xl p-6 h-full flex flex-col min-h-[500px]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                </div>
                <span className="text-gray-400 text-xs font-mono ml-2">schema.jsonld</span>
              </div>
              <button
                onClick={copyToClipboard}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-all flex items-center gap-2 text-xs"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {isCopied ? "Copied!" : "Copy"}
              </button>
            </div>

            <div className="flex-1 font-mono text-sm overflow-auto custom-scrollbar">
              <AnimatePresence mode="wait">
                <motion.pre
                  key={JSON.stringify(generatedSchema)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="text-indigo-300 whitespace-pre-wrap"
                >
                  {generatedSchema 
                    ? JSON.stringify(generatedSchema, null, 2) 
                    : "// Generate schema to see output..."}
                </motion.pre>
              </AnimatePresence>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-gray-500 text-xs">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Ready for WordPress
              </div>
              <a 
                href="https://validator.schema.org/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-indigo-400 hover:text-indigo-300 text-xs flex items-center gap-1 transition-colors"
              >
                Validate <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <footer className="pt-12 pb-6 text-center border-t border-gray-100">
        <p className="text-sm text-gray-400">
          Built for Magazine3 Schema & Structured Data WP Integration
        </p>
      </footer>
    </div>
  );
}
