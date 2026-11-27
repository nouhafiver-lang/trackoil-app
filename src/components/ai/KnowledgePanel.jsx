import { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { Brain, BookOpen } from "lucide-react";
import { Card } from "@/components/ui/shared";

export default function KnowledgePanel({ trigger }) {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const data = await appClient.entities.Knowledge.list("-created_date", 20);
      setItems(data || []);
    } catch {}
    setLoading(false);
  }

  useEffect(() => { load(); }, []);
  useEffect(() => { if (trigger) load(); }, [trigger]);

  const today = new Date().toDateString();
  const todayCount = items.filter(i => i.created_date && new Date(i.created_date).toDateString() === today).length;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center"><Brain className="w-5 h-5 text-purple-600" /></div>
          <h3 className="font-semibold text-stone-800">{t("knowledgeTitle")}</h3>
        </div>
        <span className="text-xs px-2 py-1 bg-emerald-50 text-emerald-700 rounded-full">{t("learnedToday")}: {todayCount}</span>
      </div>
      <p className="text-xs text-stone-500 mb-3">{t("knowledgeHint")}</p>
      {loading ? (
        <div className="flex justify-center py-4"><div className="w-6 h-6 border-4 border-stone-200 border-t-purple-600 rounded-full animate-spin" /></div>
      ) : items.length === 0 ? (
        <p className="text-sm text-stone-400 text-center py-4"><BookOpen className="w-5 h-5 mx-auto mb-1" />{t("noKnowledge")}</p>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {items.map(i => (
            <div key={i.id} className="text-xs p-2.5 bg-stone-50 rounded-lg border border-stone-100">
              <div className="flex justify-between mb-1">
                <span className="font-medium text-stone-700">{i.topic || i.key}</span>
                <span className="text-stone-400">{i.source}</span>
              </div>
              <p className="text-stone-500 line-clamp-2">{i.content}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}