import { useState } from "react";
import { appClient } from "@/api/appClient";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { Droplet } from "lucide-react";
import { PageHeader } from "@/components/ui/shared";
import VoiceCommand from "@/components/ai/VoiceCommand";
import DocumentScanner from "@/components/ai/DocumentScanner";
import KnowledgePanel from "@/components/ai/KnowledgePanel";
import SmartIngest from "@/components/ai/Smartlngest";

export default function Assistant() {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const [trigger, setTrigger] = useState(0);

  async function onLearn(fact) {
    try {
      await appClient.entities.Knowledge.create({
        key: fact.key,
        topic: fact.topic,
        content: fact.content,
        source: fact.source || "ai",
        confidence: 0.6,
        learnings: 1,
      });
      setTrigger(x => x + 1);
    } catch {}
  }

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="p-8">
      <PageHeader title={t("aiAssistant")} subtitle={t("aiSubtitle")} icon={Droplet} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <SmartIngest />
          <VoiceCommand onLearn={onLearn} />
          <DocumentScanner onLearn={onLearn} />
        </div>
        <KnowledgePanel trigger={trigger} />
      </div>
    </div>
  );
}